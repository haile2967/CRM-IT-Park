import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Phone,
  Mail,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  Edit2,
  Trash2,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { usePermission } from '../../hooks/usePermission';
import { communicationService } from '../../services/communicationService';
import type { CommunicationRecord } from '../../types/activityComm';
import { CommunicationModal } from './CommunicationModal';
import { DeleteConfirmModal } from '../programsEvents/DeleteConfirmModal';

export const CommunicationsPage: React.FC = () => {
  const { can } = usePermission();
  const canCreate = can('communications.create');
  const canEdit = can('communications.edit');
  const canDelete = can('communications.delete');

  const [communications, setCommunications] = useState<CommunicationRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commToEdit, setCommToEdit] = useState<CommunicationRecord | null>(null);
  const [commToDelete, setCommToDelete] = useState<CommunicationRecord | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await communicationService.getCommunications({
        search: searchTerm.trim() || undefined,
        communication_type: typeFilter !== 'all' ? typeFilter : undefined,
        direction: directionFilter !== 'all' ? directionFilter : undefined,
      });
      setCommunications(list);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load communication logs.');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, typeFilter, directionFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(null), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const confirmDelete = async () => {
    if (!commToDelete) return;
    await communicationService.deleteCommunication(commToDelete.id);
    setSuccessMessage('Communication log deleted.');
    fetchData();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'call':
        return <Phone className="w-3.5 h-3.5 text-cyan-600" />;
      case 'email':
        return <Mail className="w-3.5 h-3.5 text-purple-600" />;
      case 'meeting_note':
        return <Users className="w-3.5 h-3.5 text-emerald-600" />;
      default:
        return <MessageSquare className="w-3.5 h-3.5 text-amber-600" />;
    }
  };

  const outboundCount = communications.filter((c) => c.direction === 'outbound').length;
  const inboundCount = communications.filter((c) => c.direction === 'inbound').length;
  const callEmailCount = communications.filter((c) => c.communication_type === 'call' || c.communication_type === 'email').length;

  return (
    <AppShell
      title="Customer Communications"
      subtitle="Ethiopian IT Park — Unified Call Logs, Emails, Messages & Meeting Notes"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Customer Communications</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record and review inbound and outbound calls, emails, messages, and meeting notes per customer.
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
                  setCommToEdit(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Log Communication</span>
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Total Logs</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{communications.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Outbound</div>
            <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{outboundCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Inbound</div>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">{inboundCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Calls & Emails</div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{callEmailCount}</div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap bg-white dark:bg-[#0f172a]/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search subject, content, or outcome..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Channels</option>
              <option value="call">Phone Call</option>
              <option value="email">Email</option>
              <option value="message">Message / SMS</option>
              <option value="meeting_note">Meeting Note</option>
            </select>

            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Directions</option>
              <option value="outbound">Outbound</option>
              <option value="inbound">Inbound</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading communications...</div>
        ) : communications.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-400">
            No communications logged yet. Click "Log Communication" to record a call, email, or meeting note.
          </div>
        ) : (
          <div className="space-y-3">
            {communications.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTypeIcon(c.communication_type)}
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {c.subject || `${c.communication_type.replace('_', ' ')} interaction`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        c.direction === 'inbound'
                          ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                          : 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300'
                      }`}
                    >
                      {c.direction === 'inbound' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {c.direction}
                    </span>
                    {c.outcome && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {c.outcome}
                      </span>
                    )}
                  </div>

                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{c.content}</p>

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                    {c.account && <span>Account: <strong>{c.account.organization_name}</strong></span>}
                    {c.contact && <span>Contact: {c.contact.first_name} {c.contact.last_name}</span>}
                    {c.lead && <span>Lead: <strong>{c.lead.name}</strong></span>}
                    <span>{new Date(c.communication_at).toLocaleString()}</span>
                    {c.user && <span>Logged by: {c.user.first_name} {c.user.last_name}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setCommToEdit(c);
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
                      onClick={() => setCommToDelete(c)}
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

      <CommunicationModal
        isOpen={isModalOpen}
        commToEdit={commToEdit}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(commToEdit ? 'Communication updated.' : 'Communication logged.');
          fetchData();
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(commToDelete)}
        title="Delete Communication Log"
        message="Are you sure you want to delete this communication log?"
        onClose={() => setCommToDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default CommunicationsPage;
