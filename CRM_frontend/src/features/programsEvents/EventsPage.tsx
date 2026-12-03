import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  Users,
  MapPin,
  Edit2,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { usePermission } from '../../hooks/usePermission';
import { eventService } from '../../services/eventService';
import { programService } from '../../services/programService';
import type { EventMetrics, ParkEvent, Program } from '../../types/programEvent';
import { EventModal } from './EventModal';
import { EventDrawer } from './EventDrawer';
import { DeleteConfirmModal } from './DeleteConfirmModal';

export const EventsPage: React.FC = () => {
  const { can } = usePermission();
  const canCreate = can('events.create');
  const canEdit = can('events.edit');
  const canDelete = can('events.delete');

  const [events, setEvents] = useState<ParkEvent[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [metrics, setMetrics] = useState<EventMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<ParkEvent | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<ParkEvent | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [m, list, progList] = await Promise.all([
        eventService.getMetrics(),
        eventService.getEvents({
          search: searchTerm.trim() || undefined,
          event_type: typeFilter !== 'all' ? typeFilter : undefined,
        }),
        programService.getPrograms().catch(() => []),
      ]);
      setMetrics(m);
      setEvents(list);
      setPrograms(progList);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load events.');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, typeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(null), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const confirmDelete = async () => {
    if (!eventToDelete) return;
    await eventService.deleteEvent(eventToDelete.id);
    setSuccessMessage('Event deleted.');
    fetchData();
  };

  return (
    <AppShell
      title="Events & Demo Days"
      subtitle="Ethiopian IT Park — Ecosystem Summits, Demo Days & Participant Check-In"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Events & Demo Days</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Schedule ecosystem summits, demo days, and workshops, and manage participant registrations & check-in.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={fetchData}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  setEventToEdit(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule Event</span>
              </button>
            )}
          </div>
        </div>

        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {metrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Events</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.total_events}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Upcoming / Ongoing</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{metrics.upcoming_events}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Registrations</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.total_registrations}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Checked-In Attendees</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{metrics.attended}</div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap bg-white dark:bg-[#0f172a]/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search events or venues..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Event Types</option>
            <option value="Demo Day">Demo Day</option>
            <option value="Workshop">Workshop</option>
            <option value="Summit">Summit</option>
            <option value="Networking">Networking</option>
            <option value="Training">Training</option>
          </select>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading events...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => {
                  setSelectedEventId(ev.id);
                  setIsDrawerOpen(true);
                }}
                className="p-5 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500/60 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
                        {ev.event_type}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                        {ev.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEventToEdit(ev);
                            setIsModalOpen(true);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-cyan-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEventToDelete(ev);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{ev.event_name}</h3>

                  <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      <span>{new Date(ev.start_datetime).toLocaleString()}</span>
                    </div>
                    {ev.location && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Users className="w-3.5 h-3.5 text-cyan-600" />
                    {ev.registered_count ?? 0}{ev.capacity ? ` / ${ev.capacity}` : ''} registered
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {ev.attended_count ?? 0} attended
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EventModal
        isOpen={isModalOpen}
        eventToEdit={eventToEdit}
        programs={programs}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(eventToEdit ? 'Event updated.' : 'Event scheduled.');
          fetchData();
        }}
      />

      <EventDrawer
        eventId={selectedEventId}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdated={fetchData}
      />

      <DeleteConfirmModal
        isOpen={Boolean(eventToDelete)}
        title="Delete Event"
        subtitle="Cancel & remove scheduled event"
        message={`Are you sure you want to delete "${eventToDelete?.event_name}" and all of its registrations?`}
        confirmLabel="Delete Event"
        onClose={() => setEventToDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default EventsPage;
