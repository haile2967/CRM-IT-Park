<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BusinessHoliday;
use App\Models\BusinessHour;
use App\Services\BusinessHoursService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BusinessHoursController extends Controller
{
    public function __construct(
        private readonly BusinessHoursService $service
    ) {}

    public function show(): JsonResponse
    {
        $calendar = $this->service->getDefaultCalendar();

        return response()->json([
            'success' => true,
            'data' => $calendar,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'calendar_name' => 'sometimes|required|string|max:100',
            'timezone' => 'sometimes|required|string|max:100',
            'hours' => 'required|array|size:7',
            'hours.*.day_of_week' => 'required|integer|min:0|max:6',
            'hours.*.is_working_day' => 'required|boolean',
            'hours.*.start_time' => 'nullable|string',
            'hours.*.end_time' => 'nullable|string',
        ]);

        $calendar = $this->service->getDefaultCalendar();

        DB::transaction(function () use ($calendar, $validated) {
            $calendar->update([
                'calendar_name' => $validated['calendar_name'] ?? $calendar->calendar_name,
                'timezone' => $validated['timezone'] ?? $calendar->timezone,
            ]);

            foreach ($validated['hours'] as $item) {
                $isWorking = (bool) $item['is_working_day'];
                BusinessHour::updateOrCreate(
                    ['calendar_id' => $calendar->id, 'day_of_week' => (int) $item['day_of_week']],
                    [
                        'is_working_day' => $isWorking,
                        'start_time' => $isWorking ? ($item['start_time'] ?: '08:30:00') : null,
                        'end_time' => $isWorking ? ($item['end_time'] ?: '17:30:00') : null,
                    ]
                );
            }
        });

        BusinessHoursService::clearCache();

        return response()->json([
            'success' => true,
            'message' => 'Business hours schedule updated.',
            'data' => $this->service->getDefaultCalendar(),
        ]);
    }

    public function addHoliday(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'holiday_date' => 'required|date',
            'holiday_name' => 'required|string|max:150',
        ]);

        $calendar = $this->service->getDefaultCalendar();

        $exists = $calendar->holidays()
            ->whereDate('holiday_date', $validated['holiday_date'])
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'A holiday is already configured for this date.',
            ], 422);
        }

        $calendar->holidays()->create([
            'holiday_date' => $validated['holiday_date'],
            'holiday_name' => trim($validated['holiday_name']),
        ]);

        BusinessHoursService::clearCache();

        return response()->json([
            'success' => true,
            'message' => 'Holiday added to calendar.',
            'data' => $this->service->getDefaultCalendar(),
        ], 201);
    }

    public function removeHoliday(BusinessHoliday $holiday): JsonResponse
    {
        $holiday->delete();
        BusinessHoursService::clearCache();

        return response()->json([
            'success' => true,
            'message' => 'Holiday removed from calendar.',
            'data' => $this->service->getDefaultCalendar(),
        ]);
    }
}
