<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Activity;
use App\Models\Opportunity;
use App\Models\OpportunityType;
use App\Models\PipelineStage;
use App\Models\Program;
use App\Models\ProgramApplication;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProgramController extends Controller
{
    public function metrics(): JsonResponse
    {
        $totalPrograms = Program::count();
        $activePrograms = Program::where('is_active', true)->count();
        $totalApplications = ProgramApplication::count();
        $enrolledCount = ProgramApplication::where('status', ProgramApplication::STATUS_ACCEPTED)->count();
        $completedCount = ProgramApplication::where('status', ProgramApplication::STATUS_COMPLETED)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_programs' => $totalPrograms,
                'active_programs' => $activePrograms,
                'total_applications' => $totalApplications,
                'enrolled' => $enrolledCount,
                'completed' => $completedCount,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Program::query()
            ->with(['coordinator:id,first_name,last_name,email'])
            ->withCount([
                'applications',
                'applications as enrolled_count' => fn($q) => $q->where('status', ProgramApplication::STATUS_ACCEPTED),
                'applications as completed_count' => fn($q) => $q->where('status', ProgramApplication::STATUS_COMPLETED),
                'events',
            ]);

        if ($search = $request->input('search')) {
            $search = trim($search);
            $query->where(function ($q) use ($search) {
                $q->where('program_name', 'ilike', "%{$search}%")
                    ->orWhere('description', 'ilike', "%{$search}%");
            });
        }

        if ($type = $request->input('program_type')) {
            if ($type !== 'all') {
                $query->where('program_type', $type);
            }
        }

        if ($request->has('is_active') && $request->input('is_active') !== 'all') {
            $query->where('is_active', filter_var($request->input('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->has('is_commercial') && $request->input('is_commercial') !== 'all') {
            $query->where('is_commercial', filter_var($request->input('is_commercial'), FILTER_VALIDATE_BOOLEAN));
        }

        $programs = $query->orderBy('is_active', 'desc')
            ->orderBy('start_date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $programs,
        ]);
    }

    public function show(Program $program): JsonResponse
    {
        $program->load([
            'coordinator:id,first_name,last_name,email',
            'applications' => fn($q) => $q->with([
                'account:id,organization_name,industry,location',
                'contact:id,first_name,last_name,email,phone,role_title',
                'opportunity:id,status,value,stage_id',
                'opportunity.stage:id,stage_name',
                'reviewer:id,first_name,last_name',
            ])->orderBy('application_date', 'desc')->orderBy('id', 'desc'),
            'events' => fn($q) => $q->withCount('registrations')->orderBy('start_datetime', 'asc'),
        ])->loadCount([
            'applications',
            'applications as enrolled_count' => fn($q) => $q->where('status', ProgramApplication::STATUS_ACCEPTED),
            'applications as completed_count' => fn($q) => $q->where('status', ProgramApplication::STATUS_COMPLETED),
            'events',
        ]);

        return response()->json([
            'success' => true,
            'data' => $program,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'program_name' => 'required|string|max:255',
            'program_type' => 'required|string|max:50',
            'is_commercial' => 'sometimes|boolean',
            'description' => 'nullable|string',
            'eligibility_criteria' => 'nullable|string',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'capacity' => 'nullable|integer|min:1',
            'is_active' => 'sometimes|boolean',
            'coordinator_user_id' => 'nullable|exists:users,id',
        ]);

        $program = Program::create([
            ...$validated,
            'is_commercial' => $validated['is_commercial'] ?? false,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        AuditLogger::log('Program', $program->id, 'created', null, null, $program->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Program created successfully',
            'data' => $program->load('coordinator:id,first_name,last_name,email'),
        ], 201);
    }

    public function update(Request $request, Program $program): JsonResponse
    {
        $validated = $request->validate([
            'program_name' => 'sometimes|required|string|max:255',
            'program_type' => 'sometimes|required|string|max:50',
            'is_commercial' => 'sometimes|boolean',
            'description' => 'nullable|string',
            'eligibility_criteria' => 'nullable|string',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'capacity' => 'nullable|integer|min:1',
            'is_active' => 'sometimes|boolean',
            'coordinator_user_id' => 'nullable|exists:users,id',
        ]);

        $old = $program->toArray();
        $program->update($validated);

        AuditLogger::log('Program', $program->id, 'updated', null, $old, $program->fresh()->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Program updated successfully',
            'data' => $program->fresh(['coordinator:id,first_name,last_name,email']),
        ]);
    }

    public function destroy(Request $request, Program $program): JsonResponse
    {
        if ($program->applications()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete program with existing applications. Deactivate it instead.',
            ], 422);
        }

        $old = $program->toArray();
        $program->delete();

        AuditLogger::log('Program', $program->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Program deleted successfully',
        ]);
    }

    public function apply(Request $request, Program $program): JsonResponse
    {
        $validated = $request->validate([
            'account_id' => 'required|exists:accounts,id',
            'contact_id' => 'nullable|exists:contacts,id',
            'opportunity_id' => 'nullable|exists:opportunities,id',
            'create_opportunity' => 'sometimes|boolean',
            'estimated_value' => 'nullable|numeric|min:0',
            'application_date' => 'nullable|date',
            'status' => 'nullable|in:' . implode(',', ProgramApplication::VALID_STATUSES),
            'progress_notes' => 'nullable|string',
            'engagement_notes' => 'nullable|string',
        ]);

        if ($program->capacity) {
            $activeCount = $program->applications()
                ->whereIn('status', [ProgramApplication::STATUS_APPLIED, ProgramApplication::STATUS_ACCEPTED])
                ->count();
            if ($activeCount >= $program->capacity) {
                return response()->json([
                    'success' => false,
                    'message' => "Program capacity ({$program->capacity}) has been reached.",
                ], 422);
            }
        }

        $duplicate = $program->applications()
            ->where('account_id', $validated['account_id'])
            ->whereIn('status', [ProgramApplication::STATUS_APPLIED, ProgramApplication::STATUS_ACCEPTED])
            ->exists();

        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => 'This account already has an active application or enrollment in this program.',
            ], 422);
        }

        $user = $request->user();

        $application = DB::transaction(function () use ($program, $validated, $user) {
            $opportunityId = $validated['opportunity_id'] ?? null;

            // Model C / BR-007: Optional Opportunity creation only when program is commercial
            if (!$opportunityId && $program->is_commercial && !empty($validated['create_opportunity'])) {
                $oppType = OpportunityType::where('type_name', 'ilike', '%Incubation%')->first()
                    ?? OpportunityType::first();
                $firstStage = PipelineStage::where('is_active', true)->orderBy('display_order')->first();

                $opp = Opportunity::create([
                    'account_id' => $validated['account_id'],
                    'owner_user_id' => $user?->id,
                    'opportunity_type_id' => $oppType?->id ?? 1,
                    'stage_id' => $firstStage?->id ?? 1,
                    'value' => $validated['estimated_value'] ?? 25000,
                    'probability' => 50,
                    'expected_close_date' => now()->addMonth(),
                    'notes' => "Commercial program enrollment: {$program->program_name}",
                    'status' => 'open',
                ]);
                $opportunityId = $opp->id;
            }

            $status = $validated['status'] ?? ProgramApplication::STATUS_APPLIED;

            $app = ProgramApplication::create([
                'program_id' => $program->id,
                'account_id' => $validated['account_id'],
                'contact_id' => $validated['contact_id'] ?? null,
                'opportunity_id' => $opportunityId,
                'application_date' => $validated['application_date'] ?? now()->toDateString(),
                'status' => $status,
                'progress_notes' => $validated['progress_notes'] ?? null,
                'engagement_notes' => $validated['engagement_notes'] ?? null,
                'completed_at' => $status === ProgramApplication::STATUS_COMPLETED ? now() : null,
                'withdrawn_at' => $status === ProgramApplication::STATUS_WITHDRAWN ? now() : null,
            ]);

            $this->recordProgramEngagement($app, $program, $user?->id, "Applied to program: {$program->program_name}");

            return $app;
        });

        $application->load([
            'program:id,program_name,program_type,is_commercial',
            'account:id,organization_name,industry,location',
            'contact:id,first_name,last_name,email,phone,role_title',
            'opportunity:id,status,value,stage_id',
            'opportunity.stage:id,stage_name',
        ]);

        AuditLogger::log('ProgramApplication', $application->id, 'created', null, null, $application->toArray(), $user?->id);

        return response()->json([
            'success' => true,
            'message' => 'Program application submitted successfully',
            'data' => $application,
        ], 201);
    }

    public function updateApplication(Request $request, ProgramApplication $application): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'sometimes|required|in:' . implode(',', ProgramApplication::VALID_STATUSES),
            'contact_id' => 'nullable|exists:contacts,id',
            'opportunity_id' => 'nullable|exists:opportunities,id',
            'progress_notes' => 'nullable|string',
            'engagement_notes' => 'nullable|string',
            'review_notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $oldStatus = $application->status;
        $old = $application->toArray();

        $updates = $validated;
        if (isset($validated['status'])) {
            if ($validated['status'] === ProgramApplication::STATUS_COMPLETED && !$application->completed_at) {
                $updates['completed_at'] = now();
            }
            if ($validated['status'] === ProgramApplication::STATUS_WITHDRAWN && !$application->withdrawn_at) {
                $updates['withdrawn_at'] = now();
            }
            if ($validated['status'] !== $oldStatus) {
                $updates['reviewed_by_user_id'] = $user?->id;
                $updates['reviewed_at'] = now();
            }
        }

        $application->update($updates);
        $application->load('program');

        if (isset($validated['status']) && $validated['status'] !== $oldStatus) {
            $this->recordProgramEngagement(
                $application,
                $application->program,
                $user?->id,
                "Program status updated ({$oldStatus} -> {$validated['status']}): {$application->program->program_name}"
            );
        }

        AuditLogger::log('ProgramApplication', $application->id, 'updated', null, $old, $application->fresh()->toArray(), $user?->id);

        return response()->json([
            'success' => true,
            'message' => 'Application updated successfully',
            'data' => $application->fresh([
                'program:id,program_name,program_type,is_commercial',
                'account:id,organization_name,industry,location',
                'contact:id,first_name,last_name,email,phone,role_title',
                'opportunity:id,status,value,stage_id',
                'opportunity.stage:id,stage_name',
                'reviewer:id,first_name,last_name',
            ]),
        ]);
    }

    public function destroyApplication(Request $request, ProgramApplication $application): JsonResponse
    {
        $old = $application->toArray();
        $application->delete();

        AuditLogger::log('ProgramApplication', $application->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Program application removed successfully',
        ]);
    }

    private function recordProgramEngagement(ProgramApplication $app, Program $program, ?int $userId, string $summary): void
    {
        Activity::create([
            'account_id' => $app->account_id,
            'contact_id' => $app->contact_id,
            'opportunity_id' => $app->opportunity_id,
            'assigned_user_id' => $userId,
            'activity_type' => 'program_engagement',
            'subject' => $summary,
            'description' => $app->engagement_notes ?: $app->progress_notes ?: "Program status: {$app->status}",
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        $account = Account::find($app->account_id);
        if ($account) {
            $stamp = now()->toDateString();
            $entry = "[{$stamp}] {$summary}";
            $account->update([
                'engagement_history' => $account->engagement_history
                    ? $account->engagement_history . "\n" . $entry
                    : $entry,
            ]);
        }
    }
}
