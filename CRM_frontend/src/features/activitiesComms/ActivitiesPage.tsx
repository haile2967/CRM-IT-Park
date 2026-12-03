import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  Users,
  CheckSquare,
  Edit2,
  Trash2,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { usePermission } from '../../hooks/usePermission';
import { activityService } from '../../services/activityService';
import type { ActivityMetrics, ActivityRecord } from '../../types/activityComm';
import { ActivityModal } from './ActivityModal';
import { DeleteConfirmModal } from '../programsEvents/DeleteConfirmModal';

export const ActivitiesPage: React.FC = () => {
  const { can } = usePermission();
  const canCreate = can('activities.create');
  const canEdit = can('activities.edit');
  const canDelete = can('activities.delete');

  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [metrics, setMetrics] = useState<ActivityMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activityToEdit, setActivityToEdit] = useState<ActivityRecord | null>(null);
  const [activityToDelete, setActivityToDelete] = useState<ActivityRecord | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [m, list] = await Promise.all([
        activityService.getMetrics(),
        activityService.getActivities({
          search: searchTerm.trim() || undefined,
          activity_type: typeFilter !== 'all' ? typeFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        }),
      ]);
      setMetrics(m);
      setActivities(list);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load activities.');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, typeFilter, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(null), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const handleComplete = async (act: ActivityRecord) => {
    try {
      await activityService.completeActivity(act.id);
      setSuccessMessage(`Completed "${act.subject}".`);
      fetchData();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to complete activity.');
    }
  };

  const confirmDelete = async () => {
    if (!activityToDelete) return;
    await activityService.deleteActivity(activityToDelete.id);
    setSuccessMessage('Activity deleted.');
    fetchData();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'call':
        return <Phone className="w-3.5 h-3.5 text-cyan-600" />;
      case 'email':
        return <Mail className="w-3.5 h-3.5 text-purple-600" />;
      case 'meeting':
        return <Users className="w-3.5 h-3.5 text-emerald-600" />;
      default:
        return <CheckSquare className="w-3.5 h-3.5 text-amber-600" />;
    }
  };

  return (
    <AppShell
      title="Activities & Tasks"
      subtitle="Ethiopian IT Park — Scheduled Calls, Meetings, Reminders & Follow-Up Tasks"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Activities & Tasks</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Schedule calls, meetings, and follow-up tasks with reminders across leads, accounts, and opportunities.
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
                  setActivityToEdit(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule Activity</span>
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
              <div className="text-xs text-slate-500">Planned / Open</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.planned}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Due Today</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{metrics.due_today}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Overdue</div>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{metrics.overdue}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Completed</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{metrics.completed}</div>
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
              placeholder="Search activities..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Types</option>
              <option value="call">Call</option>
              <option value="meeting">Meeting</option>
              <option value="email">Email</option>
              <option value="task">Task</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Statuses</option>
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading activities...</div>
        ) : activities.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-400">
            No activities found. Click "Schedule Activity" to create a follow-up call, meeting, or task.
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTypeIcon(act.activity_type)}
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{act.subject}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                      {act.activity_type.replace('_', ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                        act.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : act.status === 'planned'
                          ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      {act.status.replace('_', ' ')}
                    </span>
                  </div>

                  {act.description && <p className="text-slate-600 dark:text-slate-400">{act.description}</p>}

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                    {act.account && <span>Account: <strong>{act.account.organization_name}</strong></span>}
                    {act.lead && <span>Lead: <strong>{act.lead.name}</strong></span>}
                    {act.contact && <span>Contact: {act.contact.first_name} {act.contact.last_name}</span>}
                    {act.scheduled_at && (
                      <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400">
                        <Clock className="w-3 h-3" />
                        {new Date(act.scheduled_at).toLocaleString()}
                      </span>
                    )}
                    {act.user && <span>Assigned: {act.user.first_name} {act.user.last_name}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canEdit && act.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => handleComplete(act)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Complete</span>
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivityToEdit(act);
                        setIsModalOpen(true);
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-cyan-600"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setActivityToDelete(act)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ActivityModal
        isOpen={isModalOpen}
        activityToEdit={activityToEdit}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(activityToEdit ? 'Activity updated.' : 'Activity scheduled.');
          fetchData();
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(activityToDelete)}
        title="Delete Activity"
        message={`Are you sure you want to delete "${activityToDelete?.subject}"?`}
        onClose={() => setActivityToDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default ActivitiesPage;
