<?php

namespace App\Services;

use App\Enums\TicketPriority;
use App\Mail\TicketSlaAlertMail;
use App\Models\EscalationPolicy;
use App\Models\Notification;
use App\Models\Role;
use App\Models\Ticket;
use App\Models\TicketEscalationHistory;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class TicketSlaService
{
    /**
     * Evaluate all active tickets against active escalation policies.
     *
     * @return array{checked: int, reminded: int, escalated: int, emails_sent: int}
     */
    public function evaluateActiveTickets(): array
    {
        $summary = [
            'checked' => 0,
            'reminded' => 0,
            'escalated' => 0,
            'emails_sent' => 0,
        ];

        $policies = EscalationPolicy::query()
            ->where('is_active', true)
            ->with([
                'recipients' => fn ($q) => $q->where('is_active', true)
                    ->with(['user:id,first_name,last_name,email,status', 'role:id,name,role_name']),
            ])
            ->get()
            ->keyBy(fn (EscalationPolicy $p) => $p->priority instanceof TicketPriority ? $p->priority->value : (string) $p->priority);

        if ($policies->isEmpty()) {
            return $summary;
        }

        $fallbackRoleId = Role::query()->where('name', 'System Administrator')->value('id');

        Ticket::query()
            ->active()
            ->with(['assignee:id,first_name,last_name,email,status'])
            ->chunkById(100, function (Collection $tickets) use ($policies, $fallbackRoleId, &$summary) {
                foreach ($tickets as $ticket) {
                    $summary['checked']++;

                    $priorityVal = $ticket->priority instanceof TicketPriority
                        ? $ticket->priority->value
                        : (string) $ticket->priority;

                    /** @var EscalationPolicy|null $policy */
                    $policy = $policies->get($priorityVal);
                    if (! $policy || $ticket->escalated) {
                        continue;
                    }

                    $elapsedMinutes = $ticket->elapsed_inactivity_minutes;

                    if ($elapsedMinutes >= (int) $policy->escalation_threshold_minutes) {
                        $emailsSent = $this->handleEscalation($ticket, $policy, $elapsedMinutes, $fallbackRoleId);
                        $summary['escalated']++;
                        $summary['emails_sent'] += $emailsSent;
                        continue;
                    }

                    if ($elapsedMinutes >= (int) $policy->reminder_threshold_minutes) {
                        $emailsSent = $this->handleReminder($ticket, $policy, $elapsedMinutes, $fallbackRoleId);
                        if ($emailsSent !== null) {
                            $summary['reminded']++;
                            $summary['emails_sent'] += $emailsSent;
                        }
                    }
                }
            });

        return $summary;
    }

    protected function handleEscalation(
        Ticket $ticket,
        EscalationPolicy $policy,
        int $elapsedMinutes,
        ?int $fallbackRoleId
    ): int {
        $now = now();
        $targets = $this->resolveTargets($policy, $ticket, includePolicyRecipients: true, fallbackRoleId: $fallbackRoleId);

        DB::transaction(function () use ($ticket, $policy, $elapsedMinutes, $now, $targets) {
            $ticket->update([
                'escalated' => true,
                'escalated_at' => $now,
                'inactivity_duration_seconds' => $elapsedMinutes * 60,
            ]);

            TicketEscalationHistory::create([
                'ticket_id' => $ticket->id,
                'escalation_policy_id' => $policy->id,
                'escalated_at' => $now,
                'inactivity_duration_minutes' => $elapsedMinutes,
                'notification_sent' => true,
            ]);

            $title = "SLA Escalation: {$ticket->ticket_number} ({$this->priorityLabel($ticket)})";
            $message = "Ticket {$ticket->ticket_number} has been escalated after {$elapsedMinutes}m of inactivity (threshold: {$policy->escalation_threshold_minutes}m).";

            $this->createInAppNotifications($ticket->id, 'ticket_escalation', $title, $message, $targets, $now);
        });

        return $this->sendRedactedEmails(
            $targets['emails'],
            new TicketSlaAlertMail(
                $ticket,
                'escalation',
                $elapsedMinutes,
                (int) $policy->escalation_threshold_minutes,
                (string) $policy->time_basis,
            )
        );
    }

    /**
     * @return int|null Returns number of emails sent, or null if reminder was already sent for this inactivity window.
     */
    protected function handleReminder(
        Ticket $ticket,
        EscalationPolicy $policy,
        int $elapsedMinutes,
        ?int $fallbackRoleId
    ): ?int {
        $windowStart = $ticket->last_activity_at ?? $ticket->created_at ?? now()->subDay();

        $alreadyReminded = Notification::query()
            ->where('ticket_id', $ticket->id)
            ->where('notification_type', 'ticket_reminder')
            ->where('created_at', '>=', $windowStart)
            ->exists();

        if ($alreadyReminded) {
            return null;
        }

        $now = now();
        $includePolicyRecipients = $ticket->assignee_user_id === null;
        $targets = $this->resolveTargets($policy, $ticket, $includePolicyRecipients, $fallbackRoleId);

        $title = "Inactivity Reminder: {$ticket->ticket_number} ({$this->priorityLabel($ticket)})";
        $message = "Ticket {$ticket->ticket_number} has been inactive for {$elapsedMinutes}m (reminder threshold: {$policy->reminder_threshold_minutes}m).";

        $this->createInAppNotifications($ticket->id, 'ticket_reminder', $title, $message, $targets, $now);

        return $this->sendRedactedEmails(
            $targets['emails'],
            new TicketSlaAlertMail(
                $ticket,
                'reminder',
                $elapsedMinutes,
                (int) $policy->reminder_threshold_minutes,
                (string) $policy->time_basis,
            )
        );
    }

    /**
     * @return array{user_ids: int[], role_ids: int[], emails: string[]}
     */
    protected function resolveTargets(
        EscalationPolicy $policy,
        Ticket $ticket,
        bool $includePolicyRecipients,
        ?int $fallbackRoleId
    ): array {
        $userIds = [];
        $roleIds = [];
        $emails = [];

        if ($ticket->assignee && $ticket->assignee->status === 'active') {
            $userIds[] = $ticket->assignee->id;
            if (! empty($ticket->assignee->email)) {
                $emails[] = $ticket->assignee->email;
            }
        }

        if ($includePolicyRecipients) {
            foreach ($policy->recipients as $recipient) {
                if (! $recipient->is_active) {
                    continue;
                }

                if ($recipient->user_id && $recipient->user && $recipient->user->status === 'active') {
                    $userIds[] = (int) $recipient->user_id;
                    if (! empty($recipient->user->email)) {
                        $emails[] = $recipient->user->email;
                    }
                }

                if ($recipient->role_id) {
                    $roleIds[] = (int) $recipient->role_id;
                }
            }
        }

        $userIds = array_values(array_unique($userIds));
        $roleIds = array_values(array_unique($roleIds));

        if (empty($userIds) && empty($roleIds) && $fallbackRoleId) {
            $roleIds[] = $fallbackRoleId;
        }

        if (! empty($roleIds)) {
            $roleEmails = User::query()
                ->where('status', 'active')
                ->whereNotNull('email')
                ->whereHas('roles', fn ($q) => $q->whereIn('roles.id', $roleIds))
                ->pluck('email')
                ->all();

            $emails = array_merge($emails, $roleEmails);
        }

        return [
            'user_ids' => $userIds,
            'role_ids' => $roleIds,
            'emails' => array_values(array_unique(array_filter($emails))),
        ];
    }

    /**
     * @param array{user_ids: int[], role_ids: int[], emails: string[]} $targets
     */
    protected function createInAppNotifications(
        int $ticketId,
        string $type,
        string $title,
        string $message,
        array $targets,
        $timestamp
    ): void {
        foreach ($targets['user_ids'] as $userId) {
            Notification::create([
                'recipient_user_id' => $userId,
                'ticket_id' => $ticketId,
                'notification_type' => $type,
                'title' => $title,
                'message' => $message,
                'is_read' => false,
                'sent_at' => $timestamp,
            ]);
        }

        foreach ($targets['role_ids'] as $roleId) {
            Notification::create([
                'recipient_role_id' => $roleId,
                'ticket_id' => $ticketId,
                'notification_type' => $type,
                'title' => $title,
                'message' => $message,
                'is_read' => false,
                'sent_at' => $timestamp,
            ]);
        }
    }

    /**
     * @param string[] $emails
     */
    protected function sendRedactedEmails(array $emails, TicketSlaAlertMail $mailable): int
    {
        $sent = 0;

        foreach ($emails as $email) {
            try {
                Mail::to($email)->send(clone $mailable);
                $sent++;
            } catch (\Throwable $e) {
                Log::warning('Failed to send SLA alert email', [
                    'recipient' => $email,
                    'ticket_id' => $mailable->ticket->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $sent;
    }

    protected function priorityLabel(Ticket $ticket): string
    {
        return $ticket->priority instanceof TicketPriority
            ? $ticket->priority->value
            : (string) $ticket->priority;
    }
}
