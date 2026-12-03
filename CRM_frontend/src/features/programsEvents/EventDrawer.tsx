import React, { useState, useEffect } from 'react';
import {
  X,
  CalendarDays,
  MapPin,
  Plus,
  CheckCircle2,
  Building2,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { eventService } from '../../services/eventService';
import { accountService } from '../../services/accountService';
import { contactService } from '../../services/contactService';
import { usePermission } from '../../hooks/usePermission';
import type { Account } from '../../types/account';
import type { Contact } from '../../types/contact';
import type { EventRegistration, ParkEvent, RegistrationStatus } from '../../types/programEvent';
import { DeleteConfirmModal } from './DeleteConfirmModal';

interface EventDrawerProps {
  eventId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

const REG_STATUS_COLORS: Record<RegistrationStatus, string> = {
  registered: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
  confirmed: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/50',
  attended: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  no_show: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
};

export const EventDrawer: React.FC<EventDrawerProps> = ({
  eventId,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { can } = usePermission();
  const canManageRegs = can('events.manage_registrations');

  const [event, setEvent] = useState<ParkEvent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);

  const [accountId, setAccountId] = useState<number | ''>('');
  const [contactId, setContactId] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [regToDelete, setRegToDelete] = useState<EventRegistration | null>(null);

  const loadEvent = async (id: number) => {
    setIsLoading(true);
    try {
      const data = await eventService.getEvent(id);
      setEvent(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && eventId) {
      loadEvent(eventId);
      setShowRegisterForm(false);
      setError(null);
      accountService.getAccounts({ per_page: 100 }).then((r) => setAccounts(r.data)).catch(() => {});
      contactService.getContacts({ per_page: 200 }).then((r) => setContacts(r.data)).catch(() => {});
    }
  }, [isOpen, eventId]);

  if (!isOpen) return null;

  const filteredContacts = accountId
    ? contacts.filter((c) => c.account_id === Number(accountId))
    : [];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || !accountId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await eventService.register(event.id, {
        account_id: Number(accountId),
        contact_id: contactId ? Number(contactId) : undefined,
        notes: notes.trim() || undefined,
      });
      setShowRegisterForm(false);
      setAccountId('');
      setContactId('');
      setNotes('');
      await loadEvent(event.id);
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register participant.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (reg: EventRegistration, registration_status: RegistrationStatus) => {
    if (!event) return;
    try {
      await eventService.updateRegistration(reg.id, { registration_status });
      await loadEvent(event.id);
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update registration.');
    }
  };

  const confirmDeleteReg = async () => {
    if (!event || !regToDelete) return;
    await eventService.deleteRegistration(regToDelete.id);
    await loadEvent(event.id);
    onUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-xs flex justify-end">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#0b1120] h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
                {event?.event_type || 'Event'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60">
                {event?.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
              {event?.event_name || 'Loading event...'}
            </h2>
            {event && (
              <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {new Date(event.start_datetime).toLocaleString()}
                </span>
                {event.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {event.location}
                  </span>
                )}
              </div>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {isLoading || !event ? (
            <div className="py-12 text-center text-slate-400">Loading event details...</div>
          ) : (
            <>
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              {(event.description || event.meeting_url || event.program) && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                  {event.description && <p className="text-slate-700 dark:text-slate-300">{event.description}</p>}
                  <div className="flex items-center gap-4 flex-wrap text-[11px]">
                    {event.program && (
                      <span className="text-cyan-700 dark:text-cyan-300 font-semibold">
                        Program: {event.program.program_name}
                      </span>
                    )}
                    {event.meeting_url && (
                      <a
                        href={event.meeting_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-600 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Virtual Meeting Link
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Registrations ({event.registered_count ?? event.registrations?.length ?? 0}
                    {event.capacity ? ` / ${event.capacity}` : ''}) • Attended: {event.attended_count ?? 0}
                  </h3>

                  {canManageRegs && (
                    <button
                      type="button"
                      onClick={() => setShowRegisterForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Register Participant</span>
                    </button>
                  )}
                </div>

                {showRegisterForm && (
                  <form onSubmit={handleRegister} className="p-4 rounded-xl border border-cyan-200 dark:border-cyan-800/60 bg-cyan-50/40 dark:bg-cyan-950/20 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Account *</label>
                        <select
                          value={accountId}
                          onChange={(e) => {
                            setAccountId(e.target.value ? Number(e.target.value) : '');
                            setContactId('');
                          }}
                          required
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
                        >
                          <option value="">Select organization...</option>
                          {accounts.map((a) => (
                            <option key={a.id} value={a.id}>{a.organization_name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Person</label>
                        <select
                          value={contactId}
                          onChange={(e) => setContactId(e.target.value ? Number(e.target.value) : '')}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
                        >
                          <option value="">Organization Representative</option>
                          {filteredContacts.map((c) => (
                            <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. VIP panelist or pitch slot"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setShowRegisterForm(false)} className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        Cancel
                      </button>
                      <button type="submit" disabled={isSubmitting} className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">
                        {isSubmitting ? 'Registering...' : 'Confirm Registration'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {!event.registrations?.length ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
                      No participants registered yet.
                    </div>
                  ) : (
                    event.registrations.map((reg) => (
                      <div key={reg.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-bold text-slate-900 dark:text-white">{reg.account?.organization_name}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${REG_STATUS_COLORS[reg.registration_status]}`}>
                                {reg.registration_status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {reg.contact ? `${reg.contact.first_name} ${reg.contact.last_name}` : 'Representative'}
                              {reg.notes ? ` • ${reg.notes}` : ''}
                            </p>
                          </div>
                        </div>

                        {canManageRegs && (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {reg.registration_status !== 'attended' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(reg, 'attended')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px]"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Check In (Attended)
                                </button>
                              )}
                              {reg.registration_status === 'registered' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(reg, 'confirmed')}
                                  className="px-2 py-1 rounded-md bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-semibold text-[11px]"
                                >
                                  Confirm
                                </button>
                              )}
                              {reg.registration_status !== 'cancelled' && reg.registration_status !== 'attended' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(reg, 'cancelled')}
                                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-[11px]"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setRegToDelete(reg)}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title="Remove registration"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(regToDelete)}
        title="Remove Registration"
        subtitle="Delete participant registration"
        message={`Are you sure you want to remove "${regToDelete?.account?.organization_name || 'this participant'}" from the event?`}
        confirmLabel="Remove Registration"
        onClose={() => setRegToDelete(null)}
        onConfirm={confirmDeleteReg}
      />
    </div>
  );
};
