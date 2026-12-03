<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Activity;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function metrics(): JsonResponse
    {
        $totalEvents = Event::count();
        $upcomingEvents = Event::whereIn('status', ['scheduled', 'ongoing'])->count();
        $totalRegistrations = EventRegistration::where('registration_status', '!=', EventRegistration::STATUS_CANCELLED)->count();
        $attendedCount = EventRegistration::where('registration_status', EventRegistration::STATUS_ATTENDED)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total_events' => $totalEvents,
                'upcoming_events' => $upcomingEvents,
                'total_registrations' => $totalRegistrations,
                'attended' => $attendedCount,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Event::query()
            ->with([
                'program:id,program_name,program_type',
                'organizer:id,first_name,last_name,email',
            ])
            ->withCount([
                'registrations as registered_count' => fn($q) => $q->where('registration_status', '!=', EventRegistration::STATUS_CANCELLED),
                'registrations as attended_count' => fn($q) => $q->where('registration_status', EventRegistration::STATUS_ATTENDED),
            ]);

        if ($search = $request->input('search')) {
            $search = trim($search);
            $query->where(function ($q) use ($search) {
                $q->where('event_name', 'ilike', "%{$search}%")
                    ->orWhere('location', 'ilike', "%{$search}%")
                    ->orWhere('description', 'ilike', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($type = $request->input('event_type')) {
            if ($type !== 'all') {
                $query->where('event_type', $type);
            }
        }

        if ($programId = $request->input('program_id')) {
            $query->where('program_id', $programId);
        }

        $events = $query->orderBy('start_datetime', 'desc')->orderBy('id', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $events,
        ]);
    }

    public function show(Event $event): JsonResponse
    {
        $event->load([
            'program:id,program_name,program_type',
            'organizer:id,first_name,last_name,email',
            'registrations' => fn($q) => $q->with([
                'account:id,organization_name,industry,location',
                'contact:id,first_name,last_name,email,phone,role_title',
            ])->orderBy('registered_at', 'desc'),
        ])->loadCount([
            'registrations as registered_count' => fn($q) => $q->where('registration_status', '!=', EventRegistration::STATUS_CANCELLED),
            'registrations as attended_count' => fn($q) => $q->where('registration_status', EventRegistration::STATUS_ATTENDED),
        ]);

        return response()->json([
            'success' => true,
            'data' => $event,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'program_id' => 'nullable|exists:programs,id',
            'event_name' => 'required|string|max:255',
            'event_type' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'start_datetime' => 'required|date',
            'end_datetime' => 'nullable|date|after_or_equal:start_datetime',
            'location' => 'nullable|string|max:255',
            'meeting_url' => 'nullable|string|max:500',
            'capacity' => 'nullable|integer|min:1',
            'is_public' => 'sometimes|boolean',
            'status' => 'nullable|in:' . implode(',', Event::VALID_STATUSES),
            'organizer_user_id' => 'nullable|exists:users,id',
        ]);

        $event = Event::create([
            ...$validated,
            'event_type' => $validated['event_type'] ?? 'Workshop',
            'status' => $validated['status'] ?? 'scheduled',
            'is_public' => $validated['is_public'] ?? false,
            'organizer_user_id' => $validated['organizer_user_id'] ?? $request->user()?->id,
        ]);

        AuditLogger::log('Event', $event->id, 'created', null, null, $event->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Event scheduled successfully',
            'data' => $event->load(['program:id,program_name,program_type', 'organizer:id,first_name,last_name,email']),
        ], 201);
    }

    public function update(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'program_id' => 'nullable|exists:programs,id',
            'event_name' => 'sometimes|required|string|max:255',
            'event_type' => 'nullable|string|max:50',
            'description' => 'nullable|string',
            'start_datetime' => 'sometimes|required|date',
            'end_datetime' => 'nullable|date|after_or_equal:start_datetime',
            'location' => 'nullable|string|max:255',
            'meeting_url' => 'nullable|string|max:500',
            'capacity' => 'nullable|integer|min:1',
            'is_public' => 'sometimes|boolean',
            'status' => 'nullable|in:' . implode(',', Event::VALID_STATUSES),
            'organizer_user_id' => 'nullable|exists:users,id',
        ]);

        $old = $event->toArray();
        $event->update($validated);

        AuditLogger::log('Event', $event->id, 'updated', null, $old, $event->fresh()->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Event updated successfully',
            'data' => $event->fresh(['program:id,program_name,program_type', 'organizer:id,first_name,last_name,email']),
        ]);
    }

    public function destroy(Request $request, Event $event): JsonResponse
    {
        $old = $event->toArray();
        $event->registrations()->delete();
        $event->delete();

        AuditLogger::log('Event', $event->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Event deleted successfully',
        ]);
    }

    public function register(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'account_id' => 'required|exists:accounts,id',
            'contact_id' => 'nullable|exists:contacts,id',
            'registration_status' => 'nullable|in:' . implode(',', EventRegistration::VALID_STATUSES),
            'notes' => 'nullable|string',
        ]);

        if ($event->capacity) {
            $activeCount = $event->registrations()
                ->where('registration_status', '!=', EventRegistration::STATUS_CANCELLED)
                ->count();
            if ($activeCount >= $event->capacity) {
                return response()->json([
                    'success' => false,
                    'message' => "Event capacity ({$event->capacity}) is full.",
                ], 422);
            }
        }

        $duplicate = $event->registrations()
            ->where('account_id', $validated['account_id'])
            ->when(!empty($validated['contact_id']), fn($q) => $q->where('contact_id', $validated['contact_id']))
            ->where('registration_status', '!=', EventRegistration::STATUS_CANCELLED)
            ->exists();

        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => 'This participant is already registered for the event.',
            ], 422);
        }

        $status = $validated['registration_status'] ?? EventRegistration::STATUS_REGISTERED;
        $registration = EventRegistration::create([
            'event_id' => $event->id,
            'account_id' => $validated['account_id'],
            'contact_id' => $validated['contact_id'] ?? null,
            'registration_status' => $status,
            'registered_at' => now(),
            'attended_at' => $status === EventRegistration::STATUS_ATTENDED ? now() : null,
            'notes' => $validated['notes'] ?? null,
        ]);

        $registration->load([
            'account:id,organization_name,industry,location',
            'contact:id,first_name,last_name,email,phone,role_title',
        ]);

        AuditLogger::log('EventRegistration', $registration->id, 'created', null, null, $registration->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Participant registered for event',
            'data' => $registration,
        ], 201);
    }

    public function updateRegistration(Request $request, EventRegistration $registration): JsonResponse
    {
        $validated = $request->validate([
            'registration_status' => 'sometimes|required|in:' . implode(',', EventRegistration::VALID_STATUSES),
            'notes' => 'nullable|string',
        ]);

        $oldStatus = $registration->registration_status;
        $old = $registration->toArray();

        $updates = $validated;
        if (($validated['registration_status'] ?? null) === EventRegistration::STATUS_ATTENDED && !$registration->attended_at) {
            $updates['attended_at'] = now();
        }

        $registration->update($updates);
        $registration->load('event');

        if (($validated['registration_status'] ?? null) === EventRegistration::STATUS_ATTENDED && $oldStatus !== EventRegistration::STATUS_ATTENDED) {
            Activity::create([
                'account_id' => $registration->account_id,
                'contact_id' => $registration->contact_id,
                'assigned_user_id' => $request->user()?->id,
                'activity_type' => 'event_attendance',
                'subject' => "Attended Event: {$registration->event->event_name}",
                'description' => $registration->notes ?: "Checked in at {$registration->event->location}",
                'status' => 'completed',
                'completed_at' => now(),
            ]);

            $account = Account::find($registration->account_id);
            if ($account) {
                $entry = '[' . now()->toDateString() . "] Attended event: {$registration->event->event_name}";
                $account->update([
                    'engagement_history' => $account->engagement_history
                        ? $account->engagement_history . "\n" . $entry
                        : $entry,
                ]);
            }
        }

        AuditLogger::log('EventRegistration', $registration->id, 'updated', null, $old, $registration->fresh()->toArray(), $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Registration updated',
            'data' => $registration->fresh([
                'account:id,organization_name,industry,location',
                'contact:id,first_name,last_name,email,phone,role_title',
            ]),
        ]);
    }

    public function destroyRegistration(Request $request, EventRegistration $registration): JsonResponse
    {
        $old = $registration->toArray();
        $registration->delete();

        AuditLogger::log('EventRegistration', $registration->id, 'deleted', null, $old, null, $request->user()?->id);

        return response()->json([
            'success' => true,
            'message' => 'Registration removed',
        ]);
    }
}
