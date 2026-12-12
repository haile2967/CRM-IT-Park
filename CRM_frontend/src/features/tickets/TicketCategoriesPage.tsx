import React, { useState, useEffect, useCallback } from 'react';
import { Tag, Plus, RefreshCw, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { ticketService } from '../../services/ticketService';
import type { TicketCategory } from '../../types/ticket';
import { TicketCategoryModal } from './TicketCategoryModal';
import { DeleteConfirmModal } from '../programsEvents/DeleteConfirmModal';

export const TicketCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<TicketCategory | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<TicketCategory | null>(null);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await ticketService.getCategories();
      setCategories(list);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load ticket categories.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(null), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const handleToggleActive = async (cat: TicketCategory) => {
    try {
      await ticketService.updateCategory(cat.id, { is_active: !cat.is_active });
      setSuccessMessage(`Updated "${cat.category_name}".`);
      fetchCategories();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to update category status.');
    }
  };

  const confirmDelete = async () => {
    if (!categoryToDelete) return;
    await ticketService.deleteCategory(categoryToDelete.id);
    setSuccessMessage(`Deleted "${categoryToDelete.category_name}".`);
    fetchCategories();
  };

  const activeCount = categories.filter((c) => c.is_active !== false).length;
  const totalLinkedTickets = categories.reduce((sum, c) => sum + (c.tickets_count ?? 0), 0);

  return (
    <AppShell
      title="Ticket Categories"
      subtitle="Ethiopian IT Park — Support Request Classification & Triage Taxonomy"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-cyan-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Ticket Categories</h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure support categories displayed in the Support Tickets module. Inactive categories are hidden from new ticket creation while preserving history.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchCategories}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryToEdit(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Category</span>
            </button>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Total Categories</div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{categories.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Active Categories</div>
            <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1 tabular-nums">{activeCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">Linked Support Tickets</div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{totalLinkedTickets}</div>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">Category Name</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3 text-center">Linked Tickets</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading ticket categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No ticket categories found.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">{cat.category_name}</td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400 max-w-md">
                      {cat.description || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-center font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {cat.tickets_count ?? 0}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(cat)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          cat.is_active !== false
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {cat.is_active !== false ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryToEdit(cat);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-600"
                          title="Edit Category"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCategoryToDelete(cat)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TicketCategoryModal
        isOpen={isModalOpen}
        categoryToEdit={categoryToEdit}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setSuccessMessage(categoryToEdit ? 'Ticket category updated.' : 'Ticket category created.');
          fetchCategories();
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(categoryToDelete)}
        title="Delete Ticket Category"
        subtitle="Remove category from support taxonomy"
        message={`Are you sure you want to delete "${categoryToDelete?.category_name}"? Categories with linked support tickets cannot be deleted.`}
        confirmLabel="Delete Category"
        onClose={() => setCategoryToDelete(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};

export default TicketCategoriesPage;
