<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Activity;
use App\Models\Contact;
use App\Models\Event;
use App\Models\Lead;
use App\Models\Opportunity;
use App\Models\Program;
use App\Models\Role;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));
        if (mb_strlen($q) < 1) {
            return response()->json([
                'success' => true,
                'data' => [
                    'accounts' => [],
                    'contacts' => [],
                    'leads' => [],
                    'opportunities' => [],
                    'tickets' => [],
                    'programs' => [],
                    'events' => [],
                    'activities' => [],
                    'users' => [],
                    'roles' => [],
                ],
            ]);
        }

        $user = $request->user();
        $like = "%{$q}%";

        $results = [
            'accounts' => [],
            'contacts' => [],
            'leads' => [],
            'opportunities' => [],
            'tickets' => [],
            'programs' => [],
            'events' => [],
            'activities' => [],
            'users' => [],
            'roles' => [],
        ];

        if ($user->can('accounts.view')) {
            $results['accounts'] = Account::query()
                ->visibleTo($user)
                ->where(function ($query) use ($like) {
                    $query->where('organization_name', 'ilike', $like)
                        ->orWhere('industry', 'ilike', $like)
                        ->orWhere('location', 'ilike', $like);
                })
                ->limit(5)
                ->get(['id', 'organization_name', 'industry', 'location'])
                ->map(fn($a) => [
                    'id' => $a->id,
                    'title' => $a->organization_name,
                    'subtitle' => trim(($a->industry ?: 'Organization') . ($a->location ? " • {$a->location}" : '')),
                    'route' => '/accounts',
                ]);
        }

        if ($user->can('contacts.view')) {
            $contactQuery = Contact::query()
                ->with('account:id,organization_name');

            if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
                $contactQuery->where(function ($q) use ($user) {
                    $q->where('owner_user_id', $user->id)
                        ->orWhereHas('account', fn($aq) => $aq->where('owner_user_id', $user->id));
                });
            }

            $results['contacts'] = $contactQuery
                ->where(function ($query) use ($like) {
                    $query->where('first_name', 'ilike', $like)
                        ->orWhere('last_name', 'ilike', $like)
                        ->orWhere('email', 'ilike', $like)
                        ->orWhere('phone', 'ilike', $like)
                        ->orWhere('role_title', 'ilike', $like);
                })
                ->limit(5)
                ->get(['id', 'account_id', 'first_name', 'last_name', 'role_title', 'email'])
                ->map(fn($c) => [
                    'id' => $c->id,
                    'title' => trim("{$c->first_name} {$c->last_name}"),
                    'subtitle' => trim(($c->role_title ?: 'Contact') . ($c->account ? " • {$c->account->organization_name}" : '')),
                    'route' => '/contacts',
                ]);
        }

        if ($user->can('leads.view')) {
            $results['leads'] = Lead::query()
                ->visibleTo($user)
                ->where(function ($query) use ($like) {
                    $query->where('name', 'ilike', $like)
                        ->orWhere('organization', 'ilike', $like)
                        ->orWhere('email', 'ilike', $like)
                        ->orWhere('phone', 'ilike', $like);
                })
                ->limit(5)
                ->get(['id', 'name', 'organization', 'status'])
                ->map(fn($l) => [
                    'id' => $l->id,
                    'title' => $l->name,
                    'subtitle' => trim(($l->organization ?: 'Inbound Lead') . " • " . ucfirst($l->status)),
                    'route' => '/leads',
                ]);
        }

        if ($user->can('opportunities.view')) {
            $results['opportunities'] = Opportunity::query()
                ->visibleTo($user)
                ->with(['account:id,organization_name', 'stage:id,stage_name'])
                ->where(function ($query) use ($like) {
                    $query->where('notes', 'ilike', $like)
                        ->orWhereHas('account', fn($sub) => $sub->where('organization_name', 'ilike', $like));
                })
                ->limit(5)
                ->get(['id', 'account_id', 'stage_id', 'value', 'status'])
                ->map(fn($o) => [
                    'id' => $o->id,
                    'title' => ($o->account?->organization_name ?: "Deal #{$o->id}") . " — ETB " . number_format((float) $o->value),
                    'subtitle' => $o->stage?->stage_name ?: ucfirst($o->status),
                    'route' => '/opportunities',
                ]);
        }

        if ($user->can('tickets.view')) {
            $results['tickets'] = Ticket::query()
                ->visibleTo($user)
                ->with('account:id,organization_name')
                ->where(function ($query) use ($like) {
                    $query->where('subject', 'ilike', $like)
                        ->orWhere('description', 'ilike', $like)
                        ->orWhereHas('account', fn($sub) => $sub->where('organization_name', 'ilike', $like));
                })
                ->limit(5)
                ->get(['id', 'account_id', 'subject', 'priority', 'status'])
                ->map(function ($t) {
                    $priority = $t->priority instanceof \BackedEnum ? $t->priority->value : (string) $t->priority;
                    $status = $t->status instanceof \BackedEnum ? $t->status->value : (string) $t->status;
                    return [
                        'id' => $t->id,
                        'title' => $t->subject,
                        'subtitle' => trim(($t->account?->organization_name ?: 'Ticket') . " • {$priority} • " . str_replace('_', ' ', $status)),
                        'route' => '/tickets',
                    ];
                });
        }

        if ($user->can('programs.view')) {
            $results['programs'] = Program::query()
                ->where('program_name', 'ilike', $like)
                ->orWhere('program_type', 'ilike', $like)
                ->limit(4)
                ->get(['id', 'program_name', 'program_type', 'is_active'])
                ->map(fn($p) => [
                    'id' => $p->id,
                    'title' => $p->program_name,
                    'subtitle' => "{$p->program_type} • " . ($p->is_active ? 'Active' : 'Inactive'),
                    'route' => '/programs',
                ]);
        }

        if ($user->can('events.view')) {
            $results['events'] = Event::query()
                ->where('event_name', 'ilike', $like)
                ->orWhere('location', 'ilike', $like)
                ->limit(4)
                ->get(['id', 'event_name', 'event_type', 'location'])
                ->map(fn($e) => [
                    'id' => $e->id,
                    'title' => $e->event_name,
                    'subtitle' => trim(($e->event_type ?: 'Event') . ($e->location ? " • {$e->location}" : '')),
                    'route' => '/events',
                ]);
        }

        if ($user->can('activities.view')) {
            $actQuery = Activity::query()->where('subject', 'ilike', $like);
            if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
                $actQuery->where('assigned_user_id', $user->id);
            }
            $results['activities'] = $actQuery
                ->limit(4)
                ->get(['id', 'subject', 'activity_type', 'status'])
                ->map(fn($a) => [
                    'id' => $a->id,
                    'title' => $a->subject,
                    'subtitle' => ucfirst($a->activity_type) . ' • ' . str_replace('_', ' ', $a->status),
                    'route' => '/activities',
                ]);
        }

        if ($user->can('users.view')) {
            $results['users'] = User::query()
                ->where(function ($query) use ($like) {
                    $query->where('first_name', 'ilike', $like)
                        ->orWhere('last_name', 'ilike', $like)
                        ->orWhere('email', 'ilike', $like);
                })
                ->limit(4)
                ->get(['id', 'first_name', 'last_name', 'email', 'status'])
                ->map(fn($u) => [
                    'id' => $u->id,
                    'title' => trim("{$u->first_name} {$u->last_name}") ?: $u->email,
                    'subtitle' => "{$u->email} • " . ucfirst((string) $u->status),
                    'route' => '/users',
                ]);
        }

        if ($user->can('roles.view')) {
            $results['roles'] = Role::query()
                ->where('name', 'ilike', $like)
                ->orWhere('description', 'ilike', $like)
                ->limit(4)
                ->get(['id', 'name', 'description'])
                ->map(fn($r) => [
                    'id' => $r->id,
                    'title' => $r->name,
                    'subtitle' => $r->description ?: 'CRM Role',
                    'route' => '/roles',
                ]);
        }

        return response()->json([
            'success' => true,
            'data' => $results,
        ]);
    }
}
