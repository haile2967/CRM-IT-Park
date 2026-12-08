<?php

namespace App\Mail;

use App\Enums\TicketPriority;
use App\Models\Ticket;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TicketSlaAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $ticketNumber;
    public string $priorityLabel;
    public string $statusLabel;
    public string $ticketUrl;

    /**
     * Create a redacted SLA alert email (no customer PII, descriptions, or internal comments).
     */
    public function __construct(
        public Ticket $ticket,
        public string $alertType, // 'reminder' | 'escalation'
        public int $elapsedMinutes,
        public int $thresholdMinutes,
        public string $timeBasis = 'calendar_hours',
    ) {
        $this->ticketNumber = $ticket->ticket_number;
        $this->priorityLabel = $ticket->priority instanceof TicketPriority
            ? $ticket->priority->value
            : (string) $ticket->priority;
        $this->statusLabel = ucwords(str_replace('_', ' ', (string) $ticket->status));

        $frontendUrl = rtrim((string) env('FRONTEND_URL', 'http://localhost:5174'), '/');
        $this->ticketUrl = "{$frontendUrl}/tickets";
    }

    public function envelope(): Envelope
    {
        $prefix = $this->alertType === 'escalation'
            ? '[SLA ESCALATION]'
            : '[SLA REMINDER]';

        return new Envelope(
            subject: "{$prefix} {$this->ticketNumber} ({$this->priorityLabel}) - {$this->elapsedMinutes}m Inactive",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.ticket-sla-alert',
        );
    }
}
