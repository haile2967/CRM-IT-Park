import React, { useState, useEffect } from 'react';
import { X, CalendarCheck } from 'lucide-react';
import { activityService } from '../../services/activityService';
import { accountService } from '../../services/accountService';
import { contactService } from '../../services/contactService';
import { leadService } from '../../services/leadService';
import { userService } from '../../services/userService';
import type { ActivityPriority, ActivityRecord, ActivityStatus } from '../../types/activityComm';
import type { Account } from '../../types/account';
import type { Contact } from '../../types/contact';
import type { Lead } from '../../types/lead';
import type { User } from '../../types/user';

interface ActivityModalProps {
  isOpen: boolean;
  activityToEdit?: ActivityRecord | null;
  defaultAccountId?: number | null;
  onClose: () => void;
  onSaved: (activity: ActivityRecord) => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  isOpen,
  activityToEdit,
  defaultAccountId,
  onClose,
  onSaved,
}) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [activityType, setActivityType] = useState<string>('meeting');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<ActivityPriority>('medium');
  const [status, setStatus] = useState<ActivityStatus>('planned');
  const [scheduledAt, setScheduledAt] = useState('');
  const [reminderAt, setReminderAt] = useState('');
  const [assignedUserId, setAssignedUserId] = useState<number | ''>('');
  const [accountId, setAccountId] = useState<number | ''>('');
  const [contactId, setContactId] = useState<number | ''>('');
  const [leadId, setLeadId] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    accountService.getAccounts({ per_page: 100 }).then((r) => setAccounts(r.data)).catch(() => {});
    contactService.getContacts({ per_page: 200 }).then((r) => setContacts(r.data)).catch(() => {});
    leadService.getLeadsTable({ per_page: 100 }).then((r) => setLeads(r.data)).catch(() => {});
    userService.getUsers().then(setUsers).catch(() => {});

    if (activityToEdit) {
      setActivityType(activityToEdit.activity_type || 'task');
      setSubject(activityToEdit.subject);
      setPriority(activityToEdit.priority || 'medium');
      setStatus(activityToEdit.status);
      setScheduledAt(activityToEdit.scheduled_at ? activityToEdit.scheduled_at.slice(0, 16) : '');
      setReminderAt(activityToEdit.reminder_at ? activityToEdit.reminder_at.slice(0, 16) : '');
      setAssignedUserId(activityToEdit.assigned_user_id || '');
      setAccountId(activityToEdit.account_id || '');
      setContactId(activityToEdit.contact_id || '');
      setLeadId(activityToEdit.lead_id || '');
      setDescription(activityToEdit.description || '');
    } else {
      setActivityType('meeting');
      setSubject('');
      setPriority('medium');
      setStatus('planned');
      setScheduledAt('');
      setReminderAt('');
      setAssignedUserId('');
      setAccountId(defaultAccountId || '');
      setContactId('');
      setLeadId('');
      setDescription('');
    }
    setError(null);
  }, [isOpen, activityToEdit, defaultAccountId]);

  if (!isOpen) return null;

  const filteredContacts = accountId
    ? contacts.filter((c) => c.account_id === Number(accountId))
    : contacts;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('Subject is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload: Partial<ActivityRecord> = {
        activity_type: activityType,
        subject: subject.trim(),
        priority,
        status,
        scheduled_at: scheduledAt || null,
        reminder_at: reminderAt || null,
        assigned_user_id: assignedUserId ? Number(assignedUserId) : null,
        account_id: accountId ? Number(accountId) : null,
        contact_id: contactId ? Number(contactId) : null,
        lead_id: leadId ? Number(leadId) : null,
        description: description.trim() || null,
      };

      const saved = activityToEdit
        ? await activityService.updateActivity(activityToEdit.id, payload)
        : await activityService.createActivity(payload);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save activity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {activityToEdit ? 'Edit Activity' : 'Schedule Activity'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Calls, meetings, emails & follow-up tasks</p>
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Type *</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="call">Call</option>
                <option value="meeting">Meeting</option>
                <option value="email">Email</option>
                <option value="task">Task</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActivityPriority)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ActivityStatus)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Rack B-14 lease & fiber review meeting"
              required
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Scheduled Date & Time</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Reminder Date & Time</label>
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Account (Optional)</label>
              <select
                value={accountId}
                onChange={(e) => {
                  setAccountId(e.target.value ? Number(e.target.value) : '');
                  setContactId('');
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.organization_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact (Optional)</label>
              <select
                value={contactId}
                onChange={(e) => setContactId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {filteredContacts.map((c) => (
                  <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Lead (Optional)</label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}{l.organization ? ` (${l.organization})` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Assigned To</label>
              <select
                value={assignedUserId}
                onChange={(e) => setAssignedUserId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">Current User (Self)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name || `${u.first_name} ${u.last_name}`}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes / Agenda</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Meeting agenda, call talking points, or checklist..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : activityToEdit ? 'Save Changes' : 'Schedule Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
