<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Communication;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommunicationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Communication::query()->with([
            'user:id,first_name,last_name,email',
            'account:id,organization_name',
            'contact:id,first_name,last_name,email,phone',
            'lead:id,name,organization',
            'opportunity:id,status,value',
        ]);

        if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
            $query->where('created_by_user_id', $user->id);
        }

        if ($search = $request->input('search')) {
            $search = trim($search);
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'ilike', "%{$search}%")
                    ->orWhere('content', 'ilike', "%{$search}%")
                    ->orWhere('outcome', 'ilike', "%{$search}%");
            });
        }

        if ($type = $request->input('communication_type')) {
            if ($type !== 'all') {
                $query->where('communication_type', $type);
            }
        }

        if ($direction = $request->input('direction')) {
            if ($direction !== 'all') {
                $query->where('direction', $direction);
            }
        }

        if ($accountId = $request->input('account_id')) {
            $query->where('account_id', $accountId);
        }

        if ($leadId = $request->input('lead_id')) {
            $query->where('lead_id', $leadId);
        }

        $communications = $query->orderBy('communication_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(100)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $communications,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'communication_type' => 'required|in:' . implode(',', Communication::TYPES),
            'direction' => 'nullable|in:' . implode(',', Communication::DIRECTIONS),
            'subject' => 'nullable|string|max:255',
            'content' => 'required|string',
            'outcome' => 'nullable|string|max:100',
            'communication_at' => 'nullable|date',
            'account_id' => 'nullable|exists:accounts,id',
            'contact_id' => 'nullable|exists:contacts,id',
            'lead_id' => 'nullable|exists:leads,id',
            'opportunity_id' => 'nullable|exists:opportunities,id',
            'activity_id' => 'nullable|exists:activities,id',
        ]);

        $user = $request->user();
        $comm = Communication::create([
            ...$validated,
            'direction' => $validated['direction'] ?? 'outbound',
            'communication_at' => $validated['communication_at'] ?? now(),
            'created_by_user_id' => $user->id,
        ]);

        if ($comm->account_id) {
            $account = Account::find($comm->account_id);
            if ($account) {
                $stamp = now()->toDateString();
                $label = ucfirst(str_replace('_', ' ', $comm->communication_type));
                $summary = $comm->subject ?: mb_substr($comm->content, 0, 80);
                $entry = "[{$stamp}] {$label} ({$comm->direction}): {$summary}";
                $account->update([
                    'engagement_history' => $account->engagement_history
                        ? $account->engagement_history . "\n" . $entry
                        : $entry,
                ]);
            }
        }

        AuditLogger::log('Communication', $comm->id, 'created', null, null, $comm->toArray(), $user->id);

        return response()->json([
            'success' => true,
            'message' => 'Communication logged successfully',
            'data' => $comm->load([
                'user:id,first_name,last_name,email',
                'account:id,organization_name',
                'contact:id,first_name,last_name,email,phone',
                'lead:id,name,organization',
                'opportunity:id,status,value',
            ]),
        ], 201);
    }

    public function update(Request $request, Communication $communication): JsonResponse
    {
        $validated = $request->validate([
            'communication_type' => 'sometimes|required|in:' . implode(',', Communication::TYPES),
            'direction' => 'nullable|in:' . implode(',', Communication::DIRECTIONS),
            'subject' => 'nullable|string|max:255',
            'content' => 'sometimes|required|string',
            'outcome' => 'nullable|string|max:100',
            'communication_at' => 'nullable|date',
        ]);

        $old = $communication->toArray();
        $communication->update($validated);

        AuditLogger::log('Communication', $communication->id, 'updated', null, $old, $communication->fresh()->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Communication updated',
            'data' => $communication->fresh([
                'user:id,first_name,last_name,email',
                'account:id,organization_name',
                'contact:id,first_name,last_name,email,phone',
                'lead:id,name,organization',
                'opportunity:id,status,value',
            ]),
        ]);
    }

    public function destroy(Request $request, Communication $communication): JsonResponse
    {
        $old = $communication->toArray();
        $communication->delete();

        AuditLogger::log('Communication', $communication->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Communication log deleted',
        ]);
    }
}
