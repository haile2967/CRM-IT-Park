<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Activity;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function metrics(Request $request): JsonResponse
    {
        $user = $request->user();
        $base = Activity::query();

        if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
            $base->where('assigned_user_id', $user->id);
        }

        $planned = (clone $base)->whereIn('status', ['planned', 'in_progress'])->count();
        $dueToday = (clone $base)
            ->whereIn('status', ['planned', 'in_progress'])
            ->whereDate('scheduled_at', now()->toDateString())
            ->count();
        $overdue = (clone $base)
            ->whereIn('status', ['planned', 'in_progress'])
            ->whereNotNull('scheduled_at')
            ->where('scheduled_at', '<', now())
            ->count();
        $completed = (clone $base)->where('status', 'completed')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'planned' => $planned,
                'due_today' => $dueToday,
                'overdue' => $overdue,
                'completed' => $completed,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Activity::query()->with([
            'user:id,first_name,last_name,email',
            'account:id,organization_name',
            'contact:id,first_name,last_name',
            'lead:id,name,organization',
            'opportunity:id,status,value',
        ]);

        if (!$user->hasRole(['System Administrator', 'CRM Manager'])) {
            $query->where('assigned_user_id', $user->id);
        }

        if ($search = $request->input('search')) {
            $search = trim($search);
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'ilike', "%{$search}%")
                    ->orWhere('description', 'ilike', "%{$search}%");
            });
        }

        if ($type = $request->input('activity_type')) {
            if ($type !== 'all') {
                $query->where('activity_type', $type);
            }
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($priority = $request->input('priority')) {
            if ($priority !== 'all') {
                $query->where('priority', $priority);
            }
        }

        if ($accountId = $request->input('account_id')) {
            $query->where('account_id', $accountId);
        }

        if ($leadId = $request->input('lead_id')) {
            $query->where('lead_id', $leadId);
        }

        $activities = $query->orderByRaw("CASE WHEN status IN ('planned', 'in_progress') THEN 0 ELSE 1 END ASC")
            ->orderBy('scheduled_at', 'asc')
            ->orderBy('created_at', 'desc')
            ->limit(100)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $activities,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'activity_type' => 'required|string|max:30',
            'subject' => 'required|string|max:255',
            'description' => 'nullable|string',
            'scheduled_at' => 'nullable|date',
            'reminder_at' => 'nullable|date',
            'status' => 'nullable|in:' . implode(',', Activity::STATUSES),
            'priority' => 'nullable|in:' . implode(',', Activity::PRIORITIES),
            'assigned_user_id' => 'nullable|exists:users,id',
            'lead_id' => 'nullable|exists:leads,id',
            'account_id' => 'nullable|exists:accounts,id',
            'contact_id' => 'nullable|exists:contacts,id',
            'opportunity_id' => 'nullable|exists:opportunities,id',
        ]);

        $status = $validated['status'] ?? 'planned';
        $activity = Activity::create([
            ...$validated,
            'status' => $status,
            'priority' => $validated['priority'] ?? 'medium',
            'assigned_user_id' => $validated['assigned_user_id'] ?? $request->user()?->id,
            'completed_at' => $status === 'completed' ? now() : null,
        ]);

        AuditLogger::log('Activity', $activity->id, 'created', null, null, $activity->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Activity scheduled successfully',
            'data' => $activity->load([
                'user:id,first_name,last_name,email',
                'account:id,organization_name',
                'contact:id,first_name,last_name',
                'lead:id,name,organization',
                'opportunity:id,status,value',
            ]),
        ], 201);
    }

    public function update(Request $request, Activity $activity): JsonResponse
    {
        $validated = $request->validate([
            'activity_type' => 'sometimes|required|string|max:30',
            'subject' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'scheduled_at' => 'nullable|date',
            'reminder_at' => 'nullable|date',
            'status' => 'nullable|in:' . implode(',', Activity::STATUSES),
            'priority' => 'nullable|in:' . implode(',', Activity::PRIORITIES),
            'assigned_user_id' => 'nullable|exists:users,id',
            'lead_id' => 'nullable|exists:leads,id',
            'account_id' => 'nullable|exists:accounts,id',
            'contact_id' => 'nullable|exists:contacts,id',
            'opportunity_id' => 'nullable|exists:opportunities,id',
        ]);

        $old = $activity->toArray();
        $updates = $validated;
        if (($validated['status'] ?? null) === 'completed' && !$activity->completed_at) {
            $updates['completed_at'] = now();
        }

        $activity->update($updates);

        AuditLogger::log('Activity', $activity->id, 'updated', null, $old, $activity->fresh()->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Activity updated successfully',
            'data' => $activity->fresh([
                'user:id,first_name,last_name,email',
                'account:id,organization_name',
                'contact:id,first_name,last_name',
                'lead:id,name,organization',
                'opportunity:id,status,value',
            ]),
        ]);
    }

    public function complete(Request $request, Activity $activity): JsonResponse
    {
        $old = $activity->toArray();
        $activity->update([
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        if ($activity->account_id) {
            $account = Account::find($activity->account_id);
            if ($account) {
                $entry = '[' . now()->toDateString() . "] Completed {$activity->activity_type}: {$activity->subject}";
                $account->update([
                    'engagement_history' => $account->engagement_history
                        ? $account->engagement_history . "\n" . $entry
                        : $entry,
                ]);
            }
        }

        AuditLogger::log('Activity', $activity->id, 'completed', 'status', $old['status'] ?? null, 'completed', $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Activity marked as completed',
            'data' => $activity->fresh([
                'user:id,first_name,last_name,email',
                'account:id,organization_name',
                'contact:id,first_name,last_name',
                'lead:id,name,organization',
                'opportunity:id,status,value',
            ]),
        ]);
    }

    public function destroy(Request $request, Activity $activity): JsonResponse
    {
        $old = $activity->toArray();
        $activity->delete();

        AuditLogger::log('Activity', $activity->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Activity deleted',
        ]);
    }
}
