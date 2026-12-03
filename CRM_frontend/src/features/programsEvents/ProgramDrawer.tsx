import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  Calendar,
  Plus,
  CheckCircle2,
  Briefcase,
  Building2,
  Trash2,
} from 'lucide-react';
import { programService } from '../../services/programService';
import { accountService } from '../../services/accountService';
import { contactService } from '../../services/contactService';
import { usePermission } from '../../hooks/usePermission';
import type { Account } from '../../types/account';
import type { Contact } from '../../types/contact';
import type { ApplicationStatus, Program, ProgramApplication } from '../../types/programEvent';
import { DeleteConfirmModal } from './DeleteConfirmModal';

interface ProgramDrawerProps {
  programId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

const APP_STATUS_COLORS: Record<ApplicationStatus, string> = {
  Applied: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
  'Accepted/Enrolled': 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/50',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
  Withdrawn: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export const ProgramDrawer: React.FC<ProgramDrawerProps> = ({
  programId,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { can } = usePermission();
  const canManageApps = can('programs.manage_applications');

  const [program, setProgram] = useState<Program | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);

  const [accountId, setAccountId] = useState<number | ''>('');
  const [contactId, setContactId] = useState<number | ''>('');
  const [createOpportunity, setCreateOpportunity] = useState(false);
  const [estimatedValue, setEstimatedValue] = useState('25000');
  const [progressNotes, setProgressNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appToDelete, setAppToDelete] = useState<ProgramApplication | null>(null);

  const loadProgram = async (id: number) => {
    setIsLoading(true);
    try {
      const data = await programService.getProgram(id);
      setProgram(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && programId) {
      loadProgram(programId);
      setShowApplyForm(false);
      setError(null);
      accountService.getAccounts({ per_page: 100 }).then((r) => setAccounts(r.data)).catch(() => {});
      contactService.getContacts({ per_page: 200 }).then((r) => setContacts(r.data)).catch(() => {});
    }
  }, [isOpen, programId]);

  if (!isOpen) return null;

  const filteredContacts = accountId
    ? contacts.filter((c) => c.account_id === Number(accountId))
    : [];

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !accountId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await programService.apply(program.id, {
        account_id: Number(accountId),
        contact_id: contactId ? Number(contactId) : undefined,
        create_opportunity: program.is_commercial && createOpportunity,
        estimated_value: createOpportunity ? Number(estimatedValue || 0) : undefined,
        progress_notes: progressNotes.trim() || undefined,
      });
      setShowApplyForm(false);
      setAccountId('');
      setContactId('');
      setCreateOpportunity(false);
      setProgressNotes('');
      await loadProgram(program.id);
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (app: ProgramApplication, status: ApplicationStatus) => {
    if (!program) return;
    try {
      await programService.updateApplication(app.id, { status });
      await loadProgram(program.id);
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update application status.');
    }
  };

  const confirmDeleteApp = async () => {
    if (!program || !appToDelete) return;
    await programService.deleteApplication(appToDelete.id);
    await loadProgram(program.id);
    onUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-xs flex justify-end">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#0b1120] h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60">
                {program?.program_type || 'Program'}
              </span>
              {program?.is_commercial && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                  <Briefcase className="w-3 h-3" />
                  Commercial
                </span>
              )}
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${program?.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                {program?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
              {program?.program_name || 'Loading program...'}
            </h2>
            {program?.start_date && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>{program.start_date} {program.end_date ? `→ ${program.end_date}` : ''}</span>
              </div>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {isLoading || !program ? (
            <div className="py-12 text-center text-slate-400">Loading program details...</div>
          ) : (
            <>
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              {program.description && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{program.description}</p>
                  {program.eligibility_criteria && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      <strong>Eligibility:</strong> {program.eligibility_criteria}
                    </p>
                  )}
                </div>
              )}

              {/* Applications Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-cyan-600" />
                    Program Applications ({program.applications?.length || 0}
                    {program.capacity ? ` / ${program.capacity}` : ''})
                  </h3>

                  {canManageApps && (
                    <button
                      type="button"
                      onClick={() => setShowApplyForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Enroll / Apply Account</span>
                    </button>
                  )}
                </div>

                {showApplyForm && (
                  <form onSubmit={handleApply} className="p-4 rounded-xl border border-cyan-200 dark:border-cyan-800/60 bg-cyan-50/40 dark:bg-cyan-950/20 space-y-3">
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
                          <option value="">Primary / Any Contact</option>
                          {filteredContacts.map((c) => (
                            <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Progress / Application Notes</label>
                      <input
                        type="text"
                        value={progressNotes}
                        onChange={(e) => setProgressNotes(e.target.value)}
                        placeholder="e.g. Submitted pitch deck for Cohort 2026"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>

                    {program.is_commercial && (
                      <div className="p-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 space-y-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-amber-900 dark:text-amber-200">
                          <input
                            type="checkbox"
                            checked={createOpportunity}
                            onChange={(e) => setCreateOpportunity(e.target.checked)}
                            className="rounded border-amber-400 text-cyan-600"
                          />
                          <span>Create linked Commercial Opportunity (Model C)</span>
                        </label>
                        {createOpportunity && (
                          <input
                            type="number"
                            value={estimatedValue}
                            onChange={(e) => setEstimatedValue(e.target.value)}
                            placeholder="Estimated Deal Value (ETB)"
                            className="w-full rounded-lg border border-amber-200 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setShowApplyForm(false)} className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        Cancel
                      </button>
                      <button type="submit" disabled={isSubmitting} className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">
                        {isSubmitting ? 'Submitting...' : 'Submit Application'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {!program.applications?.length ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
                      No applications yet. Click "Enroll / Apply Account" to add participants.
                    </div>
                  ) : (
                    program.applications.map((app) => (
                      <div key={app.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-bold text-slate-900 dark:text-white">{app.account?.organization_name}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${APP_STATUS_COLORS[app.status]}`}>
                                {app.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {app.contact ? `${app.contact.first_name} ${app.contact.last_name}` : 'No contact specified'} • Applied {app.application_date}
                            </p>
                          </div>

                          {app.opportunity && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                              <Briefcase className="w-3 h-3" />
                              Deal #{app.opportunity.id} ({app.opportunity.stage?.stage_name || app.opportunity.status})
                            </span>
                          )}
                        </div>

                        {app.progress_notes && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-1.5 rounded-lg">
                            {app.progress_notes}
                          </p>
                        )}

                        {canManageApps && (
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {app.status !== 'Accepted/Enrolled' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(app, 'Accepted/Enrolled')}
                                  className="px-2 py-1 rounded-md bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 font-semibold text-[11px]"
                                >
                                  Accept / Enroll
                                </button>
                              )}
                              {app.status !== 'Completed' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(app, 'Completed')}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 font-semibold text-[11px]"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Complete
                                </button>
                              )}
                              {app.status !== 'Withdrawn' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusUpdate(app, 'Withdrawn')}
                                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 font-semibold text-[11px]"
                                >
                                  Withdraw
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setAppToDelete(app)}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title="Remove application"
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
        isOpen={Boolean(appToDelete)}
        title="Remove Application"
        subtitle="Withdraw & delete program application record"
        message={`Are you sure you want to remove the application for "${appToDelete?.account?.organization_name || 'this account'}"?`}
        confirmLabel="Remove Application"
        onClose={() => setAppToDelete(null)}
        onConfirm={confirmDeleteApp}
      />
    </div>
  );
};
