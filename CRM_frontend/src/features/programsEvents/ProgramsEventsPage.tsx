import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  Users,
  Briefcase,
  MapPin,
  Edit2,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { usePermission } from '../../hooks/usePermission';
import { programService } from '../../services/programService';
import { eventService } from '../../services/eventService';
import type { EventMetrics, ParkEvent, Program, ProgramMetrics } from '../../types/programEvent';
import { ProgramModal } from './ProgramModal';
import { EventModal } from './EventModal';
import { ProgramDrawer } from './ProgramDrawer';
import { EventDrawer } from './EventDrawer';
import { DeleteConfirmModal } from './DeleteConfirmModal';

interface ProgramsEventsPageProps {
  initialTab?: 'programs' | 'events';
}

export const ProgramsEventsPage: React.FC<ProgramsEventsPageProps> = ({ initialTab = 'programs' }) => {
  const { can } = usePermission();
  const canViewPrograms = can('programs.view');
  const canCreatePrograms = can('programs.create');
  const canEditPrograms = can('programs.edit');
  const canDeletePrograms = can('programs.delete');

  const canViewEvents = can('events.view');
  const canCreateEvents = can('events.create');
  const canEditEvents = can('events.edit');
  const canDeleteEvents = can('events.delete');

  const [activeTab, setActiveTab] = useState<'programs' | 'events'>(
    initialTab === 'events' && canViewEvents ? 'events' : canViewPrograms ? 'programs' : 'events'
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const [programs, setPrograms] = useState<Program[]>([]);
  const [programMetrics, setProgramMetrics] = useState<ProgramMetrics | null>(null);
  const [events, setEvents] = useState<ParkEvent[]>([]);
  const [eventMetrics, setEventMetrics] = useState<EventMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals & Drawers
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [programToEdit, setProgramToEdit] = useState<Program | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [isProgramDrawerOpen, setIsProgramDrawerOpen] = useState(false);

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<ParkEvent | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [isEventDrawerOpen, setIsEventDrawerOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'program'; item: Program }
    | { kind: 'event'; item: ParkEvent }
    | null
  >(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const tasks: Promise<void>[] = [];

      if (canViewPrograms) {
        tasks.push(
          Promise.all([
            programService.getMetrics(),
            programService.getPrograms({
              search: searchTerm.trim() || undefined,
              program_type: activeTab === 'programs' && typeFilter !== 'all' ? typeFilter : undefined,
            }),
          ]).then(([m, list]) => {
            setProgramMetrics(m);
            setPrograms(list);
          })
        );
      }

      if (canViewEvents) {
        tasks.push(
          Promise.all([
            eventService.getMetrics(),
            eventService.getEvents({
              search: searchTerm.trim() || undefined,
              event_type: activeTab === 'events' && typeFilter !== 'all' ? typeFilter : undefined,
            }),
          ]).then(([m, list]) => {
            setEventMetrics(m);
            setEvents(list);
          })
        );
      }

      await Promise.all(tasks);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load programs and events.');
    } finally {
      setIsLoading(false);
    }
  }, [canViewPrograms, canViewEvents, searchTerm, typeFilter, activeTab]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(null), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const handleDeleteProgram = (e: React.MouseEvent, program: Program) => {
    e.stopPropagation();
    setDeleteTarget({ kind: 'program', item: program });
  };

  const handleDeleteEvent = (e: React.MouseEvent, ev: ParkEvent) => {
    e.stopPropagation();
    setDeleteTarget({ kind: 'event', item: ev });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'program') {
      await programService.deleteProgram(deleteTarget.item.id);
      setSuccessMessage('Program deleted.');
    } else {
      await eventService.deleteEvent(deleteTarget.item.id);
      setSuccessMessage('Event deleted.');
    }
    fetchData();
  };

  return (
    <AppShell
      title="Programs & Ecosystem Events"
      subtitle="Ethiopian IT Park — Incubation Cohorts, Training & Stakeholder Events"
      fullWidth
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Programs & Ecosystem Events</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage incubation cohorts, technical bootcamps, demo days, and participant attendance.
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

            {activeTab === 'programs' && canCreatePrograms && (
              <button
                type="button"
                onClick={() => {
                  setProgramToEdit(null);
                  setIsProgramModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>New Program</span>
              </button>
            )}

            {activeTab === 'events' && canCreateEvents && (
              <button
                type="button"
                onClick={() => {
                  setEventToEdit(null);
                  setIsEventModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule Event</span>
              </button>
            )}
          </div>
        </div>

        {/* Alerts */}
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

        {/* KPI Cards */}
        {activeTab === 'programs' && programMetrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Programs</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{programMetrics.total_programs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Active Cohorts</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{programMetrics.active_programs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Enrolled Participants</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{programMetrics.enrolled}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Graduated / Completed</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{programMetrics.completed}</div>
            </div>
          </div>
        )}

        {activeTab === 'events' && eventMetrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Events</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{eventMetrics.total_events}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Upcoming / Ongoing</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{eventMetrics.upcoming_events}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Registrations</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{eventMetrics.total_registrations}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Checked-In Attendees</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{eventMetrics.attended}</div>
            </div>
          </div>
        )}

        {/* Tabs & Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#0f172a]/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {canViewPrograms && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('programs');
                  setTypeFilter('all');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === 'programs'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Programs & Cohorts</span>
              </button>
            )}
            {canViewEvents && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('events');
                  setTypeFilter('all');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeTab === 'events'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span>Events & Registrations</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={activeTab === 'programs' ? 'Search programs...' : 'Search events or venues...'}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">All Types</option>
              {activeTab === 'programs' ? (
                <>
                  <option value="Incubation">Incubation</option>
                  <option value="Training">Training</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Accelerator">Accelerator</option>
                  <option value="Advisory">Advisory</option>
                </>
              ) : (
                <>
                  <option value="Demo Day">Demo Day</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Summit">Summit</option>
                  <option value="Networking">Networking</option>
                  <option value="Training">Training</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Content Grid */}
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading...</div>
        ) : activeTab === 'programs' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {programs.map((prog) => (
              <div
                key={prog.id}
                onClick={() => {
                  setSelectedProgramId(prog.id);
                  setIsProgramDrawerOpen(true);
                }}
                className="p-5 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500/60 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300">
                        {prog.program_type}
                      </span>
                      {prog.is_commercial && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                          <Briefcase className="w-3 h-3" />
                          Commercial
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {canEditPrograms && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProgramToEdit(prog);
                            setIsProgramModalOpen(true);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-cyan-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeletePrograms && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteProgram(e, prog)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {prog.program_name}
                  </h3>

                  {prog.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{prog.description}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Users className="w-3.5 h-3.5 text-cyan-600" />
                    {prog.applications_count ?? 0}{prog.capacity ? ` / ${prog.capacity}` : ''} applicants
                  </span>
                  <span>{prog.start_date || 'Flexible dates'}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => {
                  setSelectedEventId(ev.id);
                  setIsEventDrawerOpen(true);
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
                      {canEditEvents && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEventToEdit(ev);
                            setIsEventModalOpen(true);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-cyan-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDeleteEvents && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteEvent(e, ev)}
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

      {/* Modals & Drawers */}
      <ProgramModal
        isOpen={isProgramModalOpen}
        programToEdit={programToEdit}
        onClose={() => setIsProgramModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(programToEdit ? 'Program updated.' : 'Program created.');
          fetchData();
        }}
      />

      <EventModal
        isOpen={isEventModalOpen}
        eventToEdit={eventToEdit}
        programs={programs}
        onClose={() => setIsEventModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(eventToEdit ? 'Event updated.' : 'Event scheduled.');
          fetchData();
        }}
      />

      <ProgramDrawer
        programId={selectedProgramId}
        isOpen={isProgramDrawerOpen}
        onClose={() => setIsProgramDrawerOpen(false)}
        onUpdated={fetchData}
      />

      <EventDrawer
        eventId={selectedEventId}
        isOpen={isEventDrawerOpen}
        onClose={() => setIsEventDrawerOpen(false)}
        onUpdated={fetchData}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'program' ? 'Delete Program' : 'Delete Event'}
        subtitle={
          deleteTarget?.kind === 'program'
            ? 'Remove program from catalog'
            : 'Cancel & remove scheduled event'
        }
        message={
          deleteTarget?.kind === 'program'
            ? `Are you sure you want to delete "${deleteTarget.item.program_name}"? Programs with existing applications cannot be deleted.`
            : deleteTarget?.kind === 'event'
            ? `Are you sure you want to delete "${deleteTarget.item.event_name}" and all of its registrations?`
            : ''
        }
        confirmLabel={deleteTarget?.kind === 'program' ? 'Delete Program' : 'Delete Event'}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default ProgramsEventsPage;
