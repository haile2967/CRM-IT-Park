import React, { useState, useEffect } from 'react';
import { X, CalendarDays } from 'lucide-react';
import { eventService } from '../../services/eventService';
import type { EventStatus, EventType, ParkEvent, Program } from '../../types/programEvent';

interface EventModalProps {
  isOpen: boolean;
  eventToEdit?: ParkEvent | null;
  programs: Program[];
  onClose: () => void;
  onSaved: (event: ParkEvent) => void;
}

const EVENT_TYPES: EventType[] = ['Demo Day', 'Workshop', 'Summit', 'Networking', 'Training', 'Other'];
const EVENT_STATUSES: EventStatus[] = ['scheduled', 'ongoing', 'completed', 'cancelled'];

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  eventToEdit,
  programs,
  onClose,
  onSaved,
}) => {
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState<string>('Workshop');
  const [programId, setProgramId] = useState<number | ''>('');
  const [startDatetime, setStartDatetime] = useState('');
  const [endDatetime, setEndDatetime] = useState('');
  const [location, setLocation] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState<EventStatus>('scheduled');
  const [isPublic, setIsPublic] = useState(true);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (eventToEdit) {
      setEventName(eventToEdit.event_name);
      setEventType(eventToEdit.event_type || 'Workshop');
      setProgramId(eventToEdit.program_id || '');
      setStartDatetime(eventToEdit.start_datetime ? eventToEdit.start_datetime.slice(0, 16) : '');
      setEndDatetime(eventToEdit.end_datetime ? eventToEdit.end_datetime.slice(0, 16) : '');
      setLocation(eventToEdit.location || '');
      setMeetingUrl(eventToEdit.meeting_url || '');
      setCapacity(eventToEdit.capacity ? String(eventToEdit.capacity) : '');
      setStatus(eventToEdit.status);
      setIsPublic(eventToEdit.is_public);
      setDescription(eventToEdit.description || '');
    } else {
      setEventName('');
      setEventType('Demo Day');
      setProgramId('');
      setStartDatetime('');
      setEndDatetime('');
      setLocation('Ethiopian IT Park Main Auditorium');
      setMeetingUrl('');
      setCapacity('100');
      setStatus('scheduled');
      setIsPublic(true);
      setDescription('');
    }
    setError(null);
  }, [isOpen, eventToEdit]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim() || !startDatetime) {
      setError('Event name and start date/time are required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload = {
        event_name: eventName.trim(),
        event_type: eventType,
        program_id: programId ? Number(programId) : null,
        start_datetime: startDatetime,
        end_datetime: endDatetime || null,
        location: location.trim() || null,
        meeting_url: meetingUrl.trim() || null,
        capacity: capacity ? Number(capacity) : null,
        status,
        is_public: isPublic,
        description: description.trim() || null,
      };

      const saved = eventToEdit
        ? await eventService.updateEvent(eventToEdit.id, payload)
        : await eventService.createEvent(payload);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {eventToEdit ? 'Edit Park Event' : 'Schedule Park Event'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Demo days, summits & ecosystem workshops</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Event Name *</label>
            <input
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g. Cohort 2026 Investor Demo Day"
              required
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Event Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              >
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Linked Program (Optional)</label>
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value ? Number(e.target.value) : '')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="">Standalone Event</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.program_name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date & Time *</label>
              <input
                type="datetime-local"
                value={startDatetime}
                onChange={(e) => setStartDatetime(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date & Time</label>
              <input
                type="datetime-local"
                value={endDatetime}
                onChange={(e) => setEndDatetime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Location / Venue</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="IT Park Main Auditorium"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Virtual / Hybrid Meeting URL</label>
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="https://meet.itpark.et/..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
            <span className="text-slate-700 dark:text-slate-300 font-medium">Public ecosystem event</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : eventToEdit ? 'Save Changes' : 'Schedule Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
