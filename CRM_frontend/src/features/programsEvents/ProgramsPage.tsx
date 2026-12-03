import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  Search,
  Users,
  Briefcase,
  Edit2,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { usePermission } from '../../hooks/usePermission';
import { programService } from '../../services/programService';
import type { Program, ProgramMetrics } from '../../types/programEvent';
import { ProgramModal } from './ProgramModal';
import { ProgramDrawer } from './ProgramDrawer';
import { DeleteConfirmModal } from './DeleteConfirmModal';

export const ProgramsPage: React.FC = () => {
  const { can } = usePermission();
  const canCreate = can('programs.create');
  const canEdit = can('programs.edit');
  const canDelete = can('programs.delete');

  const [programs, setPrograms] = useState<Program[]>([]);
  const [metrics, setMetrics] = useState<ProgramMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [programToEdit, setProgramToEdit] = useState<Program | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [programToDelete, setProgramToDelete] = useState<Program | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [m, list] = await Promise.all([
        programService.getMetrics(),
        programService.getPrograms({
          search: searchTerm.trim() || undefined,
          program_type: typeFilter !== 'all' ? typeFilter : undefined,
        }),
      ]);
      setMetrics(m);
      setPrograms(list);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load programs.');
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
    if (!programToDelete) return;
    await programService.deleteProgram(programToDelete.id);
    setSuccessMessage('Program deleted.');
    fetchData();
  };

  return (
    <AppShell
      title="Programs & Cohorts"
      subtitle="Ethiopian IT Park — Incubation Cohorts, Technical Bootcamps & Advisory Programs"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Programs & Cohorts</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage startup incubation, training cohorts, and participant enrollment lifecycles.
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
                  setProgramToEdit(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>New Program</span>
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
              <div className="text-xs text-slate-500">Total Programs</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.total_programs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Active Cohorts</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{metrics.active_programs}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Enrolled Participants</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{metrics.enrolled}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Graduated / Completed</div>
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
              placeholder="Search programs..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Program Types</option>
            <option value="Incubation">Incubation</option>
            <option value="Training">Training</option>
            <option value="Workshop">Workshop</option>
            <option value="Accelerator">Accelerator</option>
            <option value="Advisory">Advisory</option>
          </select>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading programs...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {programs.map((prog) => (
              <div
                key={prog.id}
                onClick={() => {
                  setSelectedProgramId(prog.id);
                  setIsDrawerOpen(true);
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
                      {canEdit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProgramToEdit(prog);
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
                            setProgramToDelete(prog);
                          }}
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
        )}
      </div>

      <ProgramModal
        isOpen={isModalOpen}
        programToEdit={programToEdit}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(programToEdit ? 'Program updated.' : 'Program created.');
          fetchData();
        }}
      />

      <ProgramDrawer
        programId={selectedProgramId}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdated={fetchData}
      />

      <DeleteConfirmModal
        isOpen={Boolean(programToDelete)}
        title="Delete Program"
        subtitle="Remove program from catalog"
        message={`Are you sure you want to delete "${programToDelete?.program_name}"? Programs with existing applications cannot be deleted.`}
        confirmLabel="Delete Program"
        onClose={() => setProgramToDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default ProgramsPage;
