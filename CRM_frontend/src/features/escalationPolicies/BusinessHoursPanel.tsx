import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';
import {
  businessHoursService,
  type BusinessHourItem,
  type BusinessHoursCalendar,
} from '../../services/businessHoursService';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const BusinessHoursPanel: React.FC = () => {
  const [calendar, setCalendar] = useState<BusinessHoursCalendar | null>(null);
  const [calendarName, setCalendarName] = useState('');
  const [timezone, setTimezone] = useState('Africa/Addis_Ababa');
  const [hours, setHours] = useState<BusinessHourItem[]>([]);
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayName, setHolidayName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const applyCalendar = (cal: BusinessHoursCalendar) => {
    setCalendar(cal);
    setCalendarName(cal.calendar_name);
    setTimezone(cal.timezone || 'Africa/Addis_Ababa');
    setHours(
      [0, 1, 2, 3, 4, 5, 6].map((day) => {
        const found = cal.hours?.find((h) => h.day_of_week === day);
        return (
          found || {
            day_of_week: day,
            is_working_day: day >= 1 && day <= 5,
            start_time: '08:30:00',
            end_time: '17:30:00',
          }
        );
      })
    );
  };

  useEffect(() => {
    setIsLoading(true);
    businessHoursService
      .getCalendar()
      .then(applyCalendar)
      .catch(() => setError('Failed to load business hours configuration.'))
      .finally(() => setIsLoading(false));
  }, []);

  const handleToggleDay = (dayOfWeek: number) => {
    setHours((prev) =>
      prev.map((h) =>
        h.day_of_week === dayOfWeek
          ? {
              ...h,
              is_working_day: !h.is_working_day,
              start_time: !h.is_working_day ? h.start_time || '08:30:00' : null,
              end_time: !h.is_working_day ? h.end_time || '17:30:00' : null,
            }
          : h
      )
    );
  };

  const handleTimeChange = (dayOfWeek: number, field: 'start_time' | 'end_time', val: string) => {
    const normalized = val.length === 5 ? `${val}:00` : val;
    setHours((prev) =>
      prev.map((h) => (h.day_of_week === dayOfWeek ? { ...h, [field]: normalized } : h))
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await businessHoursService.updateSchedule({
        calendar_name: calendarName.trim() || 'Ethiopian IT Park Standard Hours',
        timezone: timezone.trim() || 'Africa/Addis_Ababa',
        hours,
      });
      applyCalendar(updated);
      setMessage('Business hours schedule saved.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save schedule.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDate || !holidayName.trim()) return;
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await businessHoursService.addHoliday({
        holiday_date: holidayDate,
        holiday_name: holidayName.trim(),
      });
      applyCalendar(updated);
      setHolidayDate('');
      setHolidayName('');
      setMessage('Holiday added.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add holiday.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveHoliday = async (id: number) => {
    setIsSaving(true);
    setError(null);
    try {
      const updated = await businessHoursService.removeHoliday(id);
      applyCalendar(updated);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to remove holiday.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800 text-xs text-slate-400">
        Loading business hours calendar...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Weekly Schedule */}
      <form
        onSubmit={handleSaveSchedule}
        className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800 p-6 space-y-5 text-xs"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-600" />
              Working Hours Schedule
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Used for policies set to <strong>Business Hours</strong> time basis (Medium & Low priority tickets).
            </p>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Schedule'}</span>
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Calendar Name</label>
            <input
              type="text"
              value={calendarName}
              onChange={(e) => setCalendarName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {hours.map((h) => (
            <div key={h.day_of_week} className="px-4 py-2.5 flex items-center justify-between gap-4 bg-white dark:bg-[#0b1120]">
              <label className="inline-flex items-center gap-2.5 cursor-pointer min-w-[130px]">
                <input
                  type="checkbox"
                  checked={h.is_working_day}
                  onChange={() => handleToggleDay(h.day_of_week)}
                  className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <span className={`font-semibold ${h.is_working_day ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                  {DAY_NAMES[h.day_of_week]}
                </span>
              </label>

              {h.is_working_day ? (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={(h.start_time || '08:30:00').slice(0, 5)}
                    onChange={(e) => handleTimeChange(h.day_of_week, 'start_time', e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-slate-900 dark:text-white"
                  />
                  <span className="text-slate-400">to</span>
                  <input
                    type="time"
                    value={(h.end_time || '17:30:00').slice(0, 5)}
                    onChange={(e) => handleTimeChange(h.day_of_week, 'end_time', e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-slate-900 dark:text-white"
                  />
                </div>
              ) : (
                <span className="text-slate-400 italic">Closed / Non-working</span>
              )}
            </div>
          ))}
        </div>
      </form>

      {/* Public Holidays */}
      <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-600" />
            Park Holidays ({calendar?.holidays?.length ?? 0})
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5">
            Inactivity clocks pause automatically on listed holidays.
          </p>
        </div>

        <form onSubmit={handleAddHoliday} className="space-y-2.5">
          <input
            type="date"
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={holidayName}
              onChange={(e) => setHolidayName(e.target.value)}
              placeholder="e.g. Ethiopian New Year"
              required
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {!calendar?.holidays?.length ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
              No holidays configured.
            </div>
          ) : (
            calendar.holidays.map((hol) => (
              <div
                key={hol.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{hol.holiday_name}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{hol.holiday_date}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveHoliday(hol.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                  title="Remove holiday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
