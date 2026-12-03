import React, { useState, useEffect } from 'react';
import { X, Layers } from 'lucide-react';
import { programService } from '../../services/programService';
import { userService } from '../../services/userService';
import type { Program, ProgramType } from '../../types/programEvent';
import type { User } from '../../types/user';

interface ProgramModalProps {
  isOpen: boolean;
  programToEdit?: Program | null;
  onClose: () => void;
  onSaved: (program: Program) => void;
}

const PROGRAM_TYPES: ProgramType[] = ['Incubation', 'Training', 'Workshop', 'Accelerator', 'Advisory'];

export const ProgramModal: React.FC<ProgramModalProps> = ({
  isOpen,
  programToEdit,
  onClose,
  onSaved,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [programName, setProgramName] = useState('');
  const [programType, setProgramType] = useState<string>('Incubation');
  const [isCommercial, setIsCommercial] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [capacity, setCapacity] = useState('');
  const [coordinatorUserId, setCoordinatorUserId] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [eligibilityCriteria, setEligibilityCriteria] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    userService.getUsers().then(setUsers).catch(() => setUsers([]));

    if (programToEdit) {
      setProgramName(programToEdit.program_name);
      setProgramType(programToEdit.program_type);
      setIsCommercial(programToEdit.is_commercial);
      setStartDate(programToEdit.start_date || '');
      setEndDate(programToEdit.end_date || '');
      setCapacity(programToEdit.capacity ? String(programToEdit.capacity) : '');
      setCoordinatorUserId(programToEdit.coordinator_user_id || '');
      setDescription(programToEdit.description || '');
      setEligibilityCriteria(programToEdit.eligibility_criteria || '');
      setIsActive(programToEdit.is_active);
    } else {
      setProgramName('');
      setProgramType('Incubation');
      setIsCommercial(false);
      setStartDate('');
      setEndDate('');
      setCapacity('');
      setCoordinatorUserId('');
      setDescription('');
      setEligibilityCriteria('');
      setIsActive(true);
    }
    setError(null);
  }, [isOpen, programToEdit]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programName.trim()) {
      setError('Program name is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload = {
        program_name: programName.trim(),
        program_type: programType,
        is_commercial: isCommercial,
        start_date: startDate || null,
        end_date: endDate || null,
        capacity: capacity ? Number(capacity) : null,
        coordinator_user_id: coordinatorUserId ? Number(coordinatorUserId) : null,
        description: description.trim() || null,
        eligibility_criteria: eligibilityCriteria.trim() || null,
        is_active: isActive,
      };

      const saved = programToEdit
        ? await programService.updateProgram(programToEdit.id, payload)
        : await programService.createProgram(payload);
      onSaved(saved);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save program.');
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
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {programToEdit ? 'Edit Park Program' : 'New Park Program'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Incubation cohorts, technical training & workshops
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Program Name *</label>
            <input
              type="text"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              placeholder="e.g. IT Park Startup Incubation Cohort 2026"
              required
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Program Type *</label>
              <select
                value={programType}
                onChange={(e) => setProgramType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              >
                {PROGRAM_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Cohort Capacity</label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="e.g. 25"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Program Coordinator</label>
            <select
              value={coordinatorUserId}
              onChange={(e) => setCoordinatorUserId(e.target.value ? Number(e.target.value) : '')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name || `${u.first_name} ${u.last_name}`}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Program overview, benefits, and milestones..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Eligibility Criteria</label>
            <input
              type="text"
              value={eligibilityCriteria}
              onChange={(e) => setEligibilityCriteria(e.target.value)}
              placeholder="e.g. Registered Ethiopian tech startup with MVP"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1 gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isCommercial}
                onChange={(e) => setIsCommercial(e.target.checked)}
                className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                Commercial program (can link to Opportunity)
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Active</span>
            </label>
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
              {isSubmitting ? 'Saving...' : programToEdit ? 'Save Changes' : 'Create Program'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
