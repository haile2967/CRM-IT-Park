<?php

namespace App\Services;

use App\Models\BusinessHour;
use App\Models\BusinessHoursCalendar;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class BusinessHoursService
{
    private static ?BusinessHoursCalendar $cachedCalendar = null;

    public static function clearCache(): void
    {
        self::$cachedCalendar = null;
    }

    public function getDefaultCalendar(): BusinessHoursCalendar
    {
        if (self::$cachedCalendar !== null) {
            return self::$cachedCalendar;
        }

        $calendar = BusinessHoursCalendar::with(['hours', 'holidays'])
            ->where('is_active', true)
            ->orderBy('id')
            ->first();

        if (!$calendar) {
            $calendar = DB::transaction(function () {
                $cal = BusinessHoursCalendar::create([
                    'calendar_name' => 'Ethiopian IT Park Standard Hours',
                    'timezone' => 'Africa/Addis_Ababa',
                    'is_active' => true,
                ]);

                // 0 = Sunday .. 6 = Saturday
                for ($day = 0; $day <= 6; $day++) {
                    $isWorking = $day >= 1 && $day <= 5;
                    BusinessHour::create([
                        'calendar_id' => $cal->id,
                        'day_of_week' => $day,
                        'start_time' => $isWorking ? '08:30:00' : null,
                        'end_time' => $isWorking ? '17:30:00' : null,
                        'is_working_day' => $isWorking,
                    ]);
                }

                return $cal->load(['hours', 'holidays']);
            });
        }

        self::$cachedCalendar = $calendar;
        return $calendar;
    }

    /**
     * Calculate elapsed working minutes between two timestamps using active calendar & holidays.
     */
    public function calculateElapsedBusinessMinutes(CarbonInterface $from, CarbonInterface $to): int
    {
        if ($to->lessThanOrEqualTo($from)) {
            return 0;
        }

        $calendar = $this->getDefaultCalendar();
        $tz = $calendar->timezone ?: 'Africa/Addis_Ababa';

        $start = Carbon::instance($from)->setTimezone($tz);
        $end = Carbon::instance($to)->setTimezone($tz);

        $hoursByDay = $calendar->hours->keyBy('day_of_week');
        $holidayDates = $calendar->holidays
            ->map(fn($h) => Carbon::parse($h->holiday_date)->format('Y-m-d'))
            ->flip()
            ->toArray();

        $totalMinutes = 0;
        $cursor = $start->copy()->startOfDay();
        $endDay = $end->copy()->startOfDay();

        while ($cursor->lessThanOrEqualTo($endDay)) {
            $dateStr = $cursor->format('Y-m-d');
            if (!isset($holidayDates[$dateStr])) {
                $dayConfig = $hoursByDay->get($cursor->dayOfWeek);
                if ($dayConfig && $dayConfig->is_working_day && $dayConfig->start_time && $dayConfig->end_time) {
                    $workStart = Carbon::parse("{$dateStr} {$dayConfig->start_time}", $tz);
                    $workEnd = Carbon::parse("{$dateStr} {$dayConfig->end_time}", $tz);

                    $overlapStart = $start->greaterThan($workStart) ? $start : $workStart;
                    $overlapEnd = $end->lessThan($workEnd) ? $end : $workEnd;

                    if ($overlapEnd->greaterThan($overlapStart)) {
                        $totalMinutes += (int) $overlapStart->diffInMinutes($overlapEnd);
                    }
                }
            }
            $cursor->addDay();
        }

        return $totalMinutes;
    }
}
