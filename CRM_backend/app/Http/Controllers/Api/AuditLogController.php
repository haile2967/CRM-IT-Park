<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\AuditLog;
use App\Models\Contact;
use App\Models\Event;
use App\Models\Lead;
use App\Models\LeadSource;
use App\Models\Opportunity;
use App\Models\OpportunityType;
use App\Models\PipelineStage;
use App\Models\Program;
use App\Models\ReferenceCategory;
use App\Models\Role;
use App\Models\Ticket;
use App\Models\TicketCategory;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function metrics(): JsonResponse
    {
        $total = AuditLog::count();
        $today = AuditLog::whereDate('created_at', now()->toDateString())->count();
        $entityTypes = AuditLog::query()
            ->select('entity_type')
            ->distinct()
            ->orderBy('entity_type')
            ->pluck('entity_type');
        $actions = AuditLog::query()
            ->select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action');

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $total,
                'today' => $today,
                'entity_types' => $entityTypes,
                'actions' => $actions,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = AuditLog::query()
            ->with(['user:id,first_name,last_name,email']);

        if ($search = $request->input('search')) {
            $search = trim($search);
            $query->where(function ($q) use ($search) {
                $q->where('entity_type', 'ilike', "%{$search}%")
                    ->orWhere('action', 'ilike', "%{$search}%")
                    ->orWhere('field_name', 'ilike', "%{$search}%")
                    ->orWhere('ip_address', 'ilike', "%{$search}%")
                    ->orWhere('old_value', 'ilike', "%{$search}%")
                    ->orWhere('new_value', 'ilike', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('first_name', 'ilike', "%{$search}%")
                            ->orWhere('last_name', 'ilike', "%{$search}%")
                            ->orWhere('email', 'ilike', "%{$search}%");
                    });
            });
        }

        if ($entityType = $request->input('entity_type')) {
            if ($entityType !== 'all') {
                $query->where('entity_type', $entityType);
            }
        }

        if ($action = $request->input('action')) {
            if ($action !== 'all') {
                $query->where('action', $action);
            }
        }

        if ($dateFrom = $request->input('date_from')) {
            $query->whereDate('created_at', '>=', $dateFrom);
        }

        if ($dateTo = $request->input('date_to')) {
            $query->whereDate('created_at', '<=', $dateTo);
        }

        $perPage = min(100, max(10, (int) $request->input('per_page', 25)));
        $logs = $query->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->paginate($perPage);

        $lookups = $this->buildLookups();
        $items = collect($logs->items())->map(fn(AuditLog $log) => $this->transformLog($log, $lookups))->values();

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    private function buildLookups(): array
    {
        return [
            'stages' => PipelineStage::pluck('stage_name', 'id')->toArray(),
            'users' => User::get(['id', 'first_name', 'last_name', 'email'])
                ->mapWithKeys(fn($u) => [$u->id => trim("{$u->first_name} {$u->last_name}") ?: $u->email])
                ->toArray(),
            'accounts' => Account::pluck('organization_name', 'id')->toArray(),
            'contacts' => Contact::get(['id', 'first_name', 'last_name'])
                ->mapWithKeys(fn($c) => [$c->id => trim("{$c->first_name} {$c->last_name}")])
                ->toArray(),
            'leads' => Lead::get(['id', 'name', 'organization'])
                ->mapWithKeys(fn($l) => [$l->id => $l->organization ? "{$l->name} ({$l->organization})" : $l->name])
                ->toArray(),
            'opportunities' => Opportunity::with('account:id,organization_name')
                ->get(['id', 'account_id', 'value'])
                ->mapWithKeys(fn($o) => [
                    $o->id => ($o->account?->organization_name ?: "Deal #{$o->id}") . ' (ETB ' . number_format((float) $o->value) . ')',
                ])
                ->toArray(),
            'tickets' => Ticket::pluck('subject', 'id')->toArray(),
            'sources' => LeadSource::pluck('source_name', 'id')->toArray(),
            'ref_categories' => ReferenceCategory::pluck('category_name', 'id')->toArray(),
            'ticket_categories' => TicketCategory::pluck('category_name', 'id')->toArray(),
            'opp_types' => OpportunityType::pluck('type_name', 'id')->toArray(),
            'programs' => Program::pluck('program_name', 'id')->toArray(),
            'events' => Event::pluck('event_name', 'id')->toArray(),
            'roles' => Role::pluck('name', 'id')->toArray(),
            'escalation_policies' => \App\Models\EscalationPolicy::get(['id', 'priority'])
                ->mapWithKeys(fn($p) => [$p->id => ($p->priority instanceof \BackedEnum ? $p->priority->value : (string) $p->priority) . ' SLA'])
                ->toArray(),
        ];
    }

    private function transformLog(AuditLog $log, array $lookups): array
    {
        $oldParsed = $this->parseValue($log->old_value);
        $newParsed = $this->parseValue($log->new_value);

        $changes = $this->buildChanges($log->field_name, $oldParsed, $newParsed, $lookups);
        $summary = $this->buildSummary($log, $changes);
        $entityLabel = $this->resolveEntityLabel($log->entity_type, (int) $log->entity_id, $lookups);

        return [
            'id' => $log->id,
            'user_id' => $log->user_id,
            'entity_type' => $log->entity_type,
            'entity_id' => $log->entity_id,
            'entity_label' => $entityLabel,
            'action' => $log->action,
            'field_name' => $log->field_name,
            'old_value' => $log->old_value,
            'new_value' => $log->new_value,
            'changes' => $changes,
            'summary' => $summary,
            'ip_address' => $log->ip_address,
            'user_agent' => $log->user_agent,
            'created_at' => $log->created_at?->toIso8601String(),
            'user' => $log->user,
        ];
    }

    private function parseValue(?string $raw): mixed
    {
        if ($raw === null || $raw === '') {
            return null;
        }
        $decoded = json_decode($raw, true);
        return json_last_error() === JSON_ERROR_NONE ? $decoded : $raw;
    }

    private function buildChanges(?string $fieldName, mixed $oldVal, mixed $newVal, array $lookups): array
    {
        $ignoredFields = ['created_at', 'updated_at', 'deleted_at'];

        if (is_array($oldVal) || is_array($newVal)) {
            $oldArr = is_array($oldVal) ? $oldVal : [];
            $newArr = is_array($newVal) ? $newVal : [];
            $keys = array_unique(array_merge(array_keys($oldArr), array_keys($newArr)));
            $changes = [];

            foreach ($keys as $key) {
                if (in_array($key, $ignoredFields, true)) {
                    continue;
                }
                $o = $oldArr[$key] ?? null;
                $n = $newArr[$key] ?? null;

                // When comparing full snapshots, skip fields that didn't change
                if (!empty($oldArr) && !empty($newArr) && $o === $n) {
                    continue;
                }

                $changes[] = [
                    'field' => $this->humanFieldLabel((string) $key),
                    'old' => $this->humanValue((string) $key, $o, $lookups),
                    'new' => $this->humanValue((string) $key, $n, $lookups),
                ];
            }

            return $changes;
        }

        if ($oldVal === null && $newVal === null) {
            return [];
        }

        $key = $fieldName ?: 'value';
        return [[
            'field' => $this->humanFieldLabel($key),
            'old' => $this->humanValue($key, $oldVal, $lookups),
            'new' => $this->humanValue($key, $newVal, $lookups),
        ]];
    }

    private function buildSummary(AuditLog $log, array $changes): string
    {
        if (empty($changes)) {
            return ucfirst(str_replace(['.', '_'], ' ', $log->action));
        }

        $parts = array_slice(array_map(function ($c) {
            if ($c['old'] === '—') {
                return "{$c['field']}: {$c['new']}";
            }
            if ($c['new'] === '—') {
                return "{$c['field']} removed ({$c['old']})";
            }
            return "{$c['field']}: {$c['old']} → {$c['new']}";
        }, $changes), 0, 2);

        $suffix = count($changes) > 2 ? ' (+' . (count($changes) - 2) . ' more)' : '';
        return implode(' • ', $parts) . $suffix;
    }

    private function resolveEntityLabel(string $entityType, int $entityId, array $lookups): string
    {
        $map = match ($entityType) {
            'Account' => $lookups['accounts'],
            'Contact' => $lookups['contacts'],
            'Lead' => $lookups['leads'],
            'Opportunity' => $lookups['opportunities'],
            'Ticket' => $lookups['tickets'],
            'Program' => $lookups['programs'],
            'Event' => $lookups['events'],
            'User' => $lookups['users'],
            'Role' => $lookups['roles'],
            'TicketCategory' => $lookups['ticket_categories'],
            'PipelineStage' => $lookups['stages'],
            'EscalationPolicy' => $lookups['escalation_policies'],
            default => [],
        };

        if (isset($map[$entityId])) {
            return "{$entityType} #{$entityId} ({$map[$entityId]})";
        }
        return "{$entityType} #{$entityId}";
    }

    private function humanFieldLabel(string $key): string
    {
        return match ($key) {
            'stage_id' => 'Stage',
            'owner_user_id' => 'Owner',
            'assigned_user_id', 'assignee_user_id' => 'Assignee',
            'coordinator_user_id' => 'Coordinator',
            'organizer_user_id' => 'Organizer',
            'reviewed_by_user_id' => 'Reviewed By',
            'account_id', 'converted_account_id' => 'Account',
            'contact_id', 'converted_contact_id' => 'Contact',
            'lead_id' => 'Lead',
            'opportunity_id', 'converted_opportunity_id' => 'Opportunity',
            'category_id', 'account_type_id' => 'Category',
            'source_id' => 'Lead Source',
            'opportunity_type_id' => 'Deal Type',
            'program_id' => 'Program',
            'event_id' => 'Event',
            default => ucwords(str_replace('_', ' ', $key)),
        };
    }

    private function humanValue(string $key, mixed $val, array $lookups): string
    {
        if ($val === null || $val === '') {
            return '—';
        }
        if (is_bool($val)) {
            return $val ? 'Yes' : 'No';
        }
        if (is_array($val)) {
            return json_encode($val);
        }

        if (is_numeric($val)) {
            $id = (int) $val;
            $resolved = match ($key) {
                'stage_id' => $lookups['stages'][$id] ?? null,
                'owner_user_id', 'assigned_user_id', 'assignee_user_id', 'coordinator_user_id', 'organizer_user_id', 'reviewed_by_user_id', 'user_id' => $lookups['users'][$id] ?? null,
                'account_id', 'converted_account_id' => $lookups['accounts'][$id] ?? null,
                'contact_id', 'converted_contact_id' => $lookups['contacts'][$id] ?? null,
                'lead_id' => $lookups['leads'][$id] ?? null,
                'opportunity_id', 'converted_opportunity_id' => $lookups['opportunities'][$id] ?? null,
                'source_id' => $lookups['sources'][$id] ?? null,
                'account_type_id' => $lookups['ref_categories'][$id] ?? null,
                'category_id' => $lookups['ref_categories'][$id] ?? $lookups['ticket_categories'][$id] ?? null,
                'opportunity_type_id' => $lookups['opp_types'][$id] ?? null,
                'program_id' => $lookups['programs'][$id] ?? null,
                'event_id' => $lookups['events'][$id] ?? null,
                default => null,
            };
            if ($resolved !== null) {
                return "{$resolved} (#{$id})";
            }
        }

        return (string) $val;
    }
}
