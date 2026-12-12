import React, { useState, useEffect } from 'react';
import { X, Users, UserPlus, Shield, User, Trash2 } from 'lucide-react';
import escalationPolicyService from '../../services/escalationPolicyService';
import { userService } from '../../services/userService';
import { roleService } from '../../services/roleService';
import type { EscalationPolicy } from '../../types/escalationPolicy';
import type { User as CRMUser } from '../../types/user';
import type { Role } from '../../types/role';

interface PolicyRecipientsModalProps {
  isOpen: boolean;
  policy: EscalationPolicy | null;
  onClose: () => void;
  onUpdated: (updatedPolicy: EscalationPolicy) => void;
}

export const PolicyRecipientsModal: React.FC<PolicyRecipientsModalProps> = ({
  isOpen,
  policy,
  onClose,
  onUpdated,
}) => {
  const [users, setUsers] = useState<CRMUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [recipientType, setRecipientType] = useState<'role' | 'user'>('role');
  const [selectedRoleId, setSelectedRoleId] = useState<number | ''>('');
  const [selectedUserId, setSelectedUserId] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSelectedRoleId('');
    setSelectedUserId('');
    userService.getUsers().then(setUsers).catch(() => {});
    roleService.getRoles().then(setRoles).catch(() => {});
  }, [isOpen]);

  if (!isOpen || !policy) return null;

  const recipients = policy.recipients || [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recipientType === 'role' && !selectedRoleId) return;
    if (recipientType === 'user' && !selectedUserId) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await escalationPolicyService.addRecipient(
        policy.id,
        recipientType === 'role'
          ? { role_id: Number(selectedRoleId) }
          : { user_id: Number(selectedUserId) }
      );
      onUpdated(updated);
      setSelectedRoleId('');
      setSelectedUserId('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add escalation recipient.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (recipientId: number) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await escalationPolicyService.removeRecipient(policy.id, recipientId);
      onUpdated(updated);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to remove escalation recipient.');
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
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Escalation Recipients — {policy.priority} Priority
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose who receives redacted escalation alerts when SLA is breached
              </p>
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

        <form onSubmit={handleAdd} className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRecipientType('role')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold ${
                recipientType === 'role'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Notify Role</span>
            </button>
            <button
              type="button"
              onClick={() => setRecipientType('user')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold ${
                recipientType === 'user'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Notify Specific User</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {recipientType === 'role' ? (
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value ? Number(e.target.value) : '')}
                required
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">Select CRM Role...</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            ) : (
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value ? Number(e.target.value) : '')}
                required
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
              >
                <option value="">Select Staff User...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name || `${u.first_name} ${u.last_name}`} ({u.email})
                  </option>
                ))}
              </select>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-2 max-h-60 overflow-y-auto text-xs">
          <div className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
            Configured Recipients ({recipients.length})
          </div>

          {recipients.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
              No escalation recipients configured yet. Add a role (e.g. CRM Manager) or specific user above.
            </div>
          ) : (
            recipients.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {rec.role ? (
                    <Shield className="w-4 h-4 text-purple-600 shrink-0" />
                  ) : (
                    <User className="w-4 h-4 text-cyan-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {rec.role ? `${rec.role.name} (All Role Members)` : rec.user?.name || `User #${rec.user_id}`}
                    </div>
                    {rec.user?.email && (
                      <div className="text-[11px] text-slate-400 truncate">{rec.user.email}</div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRemove(rec.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                  title="Remove recipient"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
