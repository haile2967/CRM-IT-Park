<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EscalationPolicy\CreateEscalationPolicyRequest;
use App\Http\Requests\EscalationPolicy\ToggleEscalationPolicyStatusRequest;
use App\Http\Requests\EscalationPolicy\UpdateEscalationPolicyRequest;
use App\Http\Requests\EscalationPolicy\UpdateReminderThresholdRequest;
use App\Http\Resources\EscalationPolicyResource;
use App\Models\EscalationPolicy;
use App\Models\EscalationRecipient;
use App\Services\EscalationPolicyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class EscalationPolicyController extends Controller
{
    public function __construct(
        private readonly EscalationPolicyService $service
    ) {}

    /**
     * List all escalation policies and reminder threshold configurations.
     *
     * Authorized role: System Administrator
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $policies = $this->service->getAllPolicies($request->query());

        return EscalationPolicyResource::collection($policies);
    }

    /**
     * Create / configure a new escalation policy and reminder threshold.
     *
     * Authorized role: System Administrator
     */
    public function store(CreateEscalationPolicyRequest $request): JsonResponse
    {
        $policy = $this->service->createPolicy(
            $request->validated(),
            $request->user()->id
        );

        $priorityName = $policy->priority->value;

        return response()->json([
            'success' => true,
            'message' => "Escalation policy for priority \"{$priorityName}\" created successfully.",
            'data'    => [
                'policy' => new EscalationPolicyResource($policy),
            ],
        ], 201);
    }

    /**
     * View details of a specific escalation policy and its reminder threshold.
     *
     * Authorized role: System Administrator
     */
    public function show(EscalationPolicy $escalation_policy): JsonResponse
    {
        $escalation_policy->load('createdByUser');

        return response()->json([
            'success' => true,
            'data'    => [
                'policy' => new EscalationPolicyResource($escalation_policy),
            ],
        ]);
    }

    /**
     * Update an escalation policy configuration.
     *
     * Authorized role: System Administrator
     */
    public function update(UpdateEscalationPolicyRequest $request, EscalationPolicy $escalation_policy): JsonResponse
    {
        $policy = $this->service->updatePolicy($escalation_policy, $request->validated());
        $priorityName = $policy->priority->value;

        return response()->json([
            'success' => true,
            'message' => "Escalation policy for priority \"{$priorityName}\" updated successfully.",
            'data'    => [
                'policy' => new EscalationPolicyResource($policy),
            ],
        ]);
    }

    /**
     * Update the reminder threshold specifically for a ticket priority.
     *
     * Authorized role: System Administrator
     */
    public function updateReminderThreshold(
        UpdateReminderThresholdRequest $request,
        EscalationPolicy $escalation_policy
    ): JsonResponse {
        $policy = $this->service->updateReminderThreshold(
            $escalation_policy,
            (int) $request->validated('reminder_threshold_minutes')
        );

        $priorityName = $policy->priority->value;

        return response()->json([
            'success' => true,
            'message' => "Reminder threshold for priority \"{$priorityName}\" updated to {$policy->reminder_threshold_minutes} minutes.",
            'data'    => [
                'policy' => new EscalationPolicyResource($policy),
            ],
        ]);
    }

    /**
     * Activate or deactivate an escalation policy.
     *
     * Authorized role: System Administrator
     */
    public function toggleStatus(
        ToggleEscalationPolicyStatusRequest $request,
        EscalationPolicy $escalation_policy
    ): JsonResponse {
        $isActive = $request->boolean('is_active');

        if ($escalation_policy->is_active === $isActive) {
            $state = $isActive ? 'active' : 'inactive';
            return response()->json([
                'success' => false,
                'message' => "Escalation policy for priority \"{$escalation_policy->priority->value}\" is already {$state}.",
            ], 422);
        }

        $policy = $this->service->toggleStatus($escalation_policy, $isActive);
        $state = $isActive ? 'activated' : 'deactivated';

        return response()->json([
            'success' => true,
            'message' => "Escalation policy for priority \"{$policy->priority->value}\" {$state} successfully.",
            'data'    => [
                'policy' => new EscalationPolicyResource($policy),
            ],
        ]);
    }

    /**
     * Delete an escalation policy configuration.
     *
     * Authorized role: System Administrator
     */
    public function destroy(EscalationPolicy $escalation_policy): JsonResponse
    {
        try {
            $priorityName = $escalation_policy->priority->value;
            $this->service->deletePolicy($escalation_policy);

            return response()->json([
                'success' => true,
                'message' => "Escalation policy for priority \"{$priorityName}\" deleted successfully.",
            ]);
        } catch (\RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Add a user or role recipient to an escalation policy.
     */
    public function addRecipient(Request $request, EscalationPolicy $escalation_policy): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id|required_without:role_id',
            'role_id' => 'nullable|exists:roles,id|required_without:user_id',
        ]);

        if (!empty($validated['user_id']) && !empty($validated['role_id'])) {
            return response()->json([
                'success' => false,
                'message' => 'Specify either a user or a role per recipient entry.',
            ], 422);
        }

        $exists = $escalation_policy->recipients()
            ->when(!empty($validated['user_id']), fn ($q) => $q->where('user_id', $validated['user_id']))
            ->when(!empty($validated['role_id']), fn ($q) => $q->where('role_id', $validated['role_id']))
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'This recipient is already configured for this escalation policy.',
            ], 422);
        }

        $escalation_policy->recipients()->create([
            'user_id'   => $validated['user_id'] ?? null,
            'role_id'   => $validated['role_id'] ?? null,
            'is_active' => true,
        ]);

        $escalation_policy->load(['createdByUser', 'recipients.user:id,first_name,last_name,email', 'recipients.role:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Escalation recipient added successfully.',
            'data'    => [
                'policy' => new EscalationPolicyResource($escalation_policy),
            ],
        ], 201);
    }

    /**
     * Remove a recipient from an escalation policy.
     */
    public function removeRecipient(EscalationPolicy $escalation_policy, EscalationRecipient $recipient): JsonResponse
    {
        if ((int) $recipient->escalation_policy_id !== (int) $escalation_policy->id) {
            return response()->json([
                'success' => false,
                'message' => 'Recipient does not belong to this escalation policy.',
            ], 404);
        }

        $recipient->delete();
        $escalation_policy->load(['createdByUser', 'recipients.user:id,first_name,last_name,email', 'recipients.role:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Escalation recipient removed successfully.',
            'data'    => [
                'policy' => new EscalationPolicyResource($escalation_policy),
            ],
        ]);
    }
}
