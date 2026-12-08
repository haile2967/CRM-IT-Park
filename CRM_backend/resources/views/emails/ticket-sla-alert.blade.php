<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Ticket SLA Alert</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 24px;">
    <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
        <div style="padding: 18px 24px; background-color: {{ $alertType === 'escalation' ? '#dc2626' : '#d97706' }}; color: #ffffff;">
            <p style="margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.9;">
                Ethiopian IT Park CRM · Automated SLA Monitor
            </p>
            <h1 style="margin: 6px 0 0 0; font-size: 18px; font-weight: 700;">
                {{ $alertType === 'escalation' ? 'Ticket Escalated Due to Inactivity' : 'Ticket Inactivity Reminder' }}
            </h1>
        </div>

        <div style="padding: 24px;">
            <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.5; color: #334155;">
                Ticket <strong>{{ $ticketNumber }}</strong> has reached the
                <strong>{{ $alertType === 'escalation' ? 'escalation' : 'reminder' }}</strong>
                inactivity threshold. Customer details and ticket contents are redacted from email alerts for security.
            </p>

            <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 42%;">Ticket Reference</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">{{ $ticketNumber }}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">Priority</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">{{ $priorityLabel }}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">Current Status</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">{{ $statusLabel }}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">Elapsed Inactivity</td>
                    <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">{{ $elapsedMinutes }} minutes ({{ $timeBasis === 'business_hours' ? 'Business Hours' : 'Calendar Hours' }})</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; color: #64748b;">Configured Threshold</td>
                    <td style="padding: 8px 0; font-weight: 600;">{{ $thresholdMinutes }} minutes</td>
                </tr>
            </table>

            <a href="{{ $ticketUrl }}" style="display: inline-block; padding: 10px 18px; background-color: #0284c7; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">
                Open Tickets Workspace
            </a>
        </div>

        <div style="padding: 12px 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
            Please sign in to the CRM to inspect ticket notes and respond. Do not reply to this automated message.
        </div>
    </div>
</body>
</html>
