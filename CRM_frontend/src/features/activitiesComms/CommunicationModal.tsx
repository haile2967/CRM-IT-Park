import React, { useState, useEffect } from 'react';
import { X, MessageSquarePlus } from 'lucide-react';
import { communicationService } from '../../services/communicationService';
import { accountService } from '../../services/accountService';
import { contactService } from '../../services/contactService';
import { leadService } from '../../services/leadService';
import type { CommunicationDirection, CommunicationRecord, CommunicationType } from '../../types/activityComm';
import type { Account } from '../../types/account';
import type { Contact } from '../../types/contact';
import type { Lead } from '../../types/lead';

interface CommunicationModalProps {
  isOpen: boolean;
  commToEdit?: CommunicationRecord | null;
  defaultAccountId?: number | null;
  onClose: () => void;
  onSaved: (comm: CommunicationRecord) => void;
}

export const CommunicationModal: React.FC<CommunicationModalProps> = ({
  isOpen,
  commToEdit,
  defaultAccountId,
  onClose,
  onSaved,
}) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

  const [communicationType, setCommunicationType] = useState<CommunicationType>('call');
  const [direction, setDirection] = useState<CommunicationDirection>('outbound');
  const [subject, setSubject] = useState('');
  const [outcome, setOutcome] = useState('');
  const [communicationAt, setCommunicationAt] = useState('');
  const [accountId, setAccountId] = useState<number | ''>('');
  const [contactId, setContactId] = useState<number | ''>('');
  const [leadId, setLeadId] = useState<number | ''>('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    accountService.getAccounts({ per_page: 100 }).then((r) => setAccounts(r.data)).catch(() => {});
    contactService.getContacts({ per_page: 200 }).then((r) => setContacts(r.data)).catch(() => {});
    leadService.getLeadsTable({ per_page: 100 }).then((r) => setLeads(r.data)).catch(() => {});

    if (commToEdit) {
      setCommunicationType(commToEdit.communication_type);
      setDirection(commToEdit.direction || 'outbound');
      setSubject(commToEdit.subject || '');
      setOutcome(commToEdit.outcome || '');
      setCommunicationAt(commToEdit.communication_at ? commToEdit.communication_at.slice(0, 16) : '');
      setAccountId(commToEdit.account_id || '');
      setContactId(commToEdit.contact_id || '');
      setLeadId(commToEdit.lead_id || '');
      setContent(commToEdit.content || '');
    } else {
      setCommunicationType('call');
      setDirection('outbound');
      setSubject('');
      setOutcome('Connected');
      setCommunicationAt(new Date().toISOString().slice(0, 16));
      setAccountId(defaultAccountId || '');
      setContactId('');
      setLeadId('');
      setContent('');
    }
    setError(null);
  }, [isOpen, commToEdit, defaultAccountId]);

  if (!isOpen) return null;

  const filteredContacts = accountId
    ? contacts.filter((c) => c.account_id === Number(accountId))
    : contacts;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError('Communication summary/content is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload: Partial<CommunicationRecord> = {
        communication_type: communicationType,
        direction,
        subject: subject.trim() || null,
        outcome: outcome.trim() || null,
        communication_at: communicationAt || undefined,
        account_id: accountId ? Number(accountId) : null,
        contact_id: contactId ? Number(contactId) : null,
        lead_id: leadId ? Number(leadId) : null,
        content: content.trim(),
      };

      const saved = commToEdit
        ? await communicationService.updateCommunication(commToEdit.id, payload)
        : await communicationService.createCommunication(payload);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to log communication.');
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
              <MessageSquarePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {commToEdit ? 'Edit Communication Log' : 'Log Customer Communication'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Calls, emails, messages & meeting notes</p>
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
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Channel *</label>
              <select
                value={communicationType}
                onChange={(e) => setCommunicationType(e.target.value as CommunicationType)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="call">Phone Call</option>
                <option value="email">Email</option>
                <option value="message">Message / SMS</option>
                <option value="meeting_note">Meeting Note</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Direction</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as CommunicationDirection)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="outbound">Outbound</option>
                <option value="inbound">Inbound</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Outcome</label>
              <input
                type="text"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="e.g. Connected"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Fiber delivery confirmation"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Date & Time</label>
              <input
                type="datetime-local"
                value={communicationAt}
                onChange={(e) => setCommunicationAt(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Account</label>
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
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact</label>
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
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Lead</label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Summary / Notes *</label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Record key discussion points, commitments, and next steps..."
              required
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
              {isSubmitting ? 'Saving...' : commToEdit ? 'Save Changes' : 'Log Communication'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
