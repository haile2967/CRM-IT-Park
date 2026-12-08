import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { auditLogService, type AuditLogEntry, type AuditLogMetrics } from '../../services/auditLogService';

function formatValuePreview(raw: string | null): string {
  if (!raw) return '—';
  try {
    const parsed = JSON.parse(raw);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return raw;
  }
}

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [metrics, setMetrics] = useState<AuditLogMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [m, res] = await Promise.all([
        auditLogService.getMetrics(),
        auditLogService.getLogs({
          search: searchTerm.trim() || undefined,
          entity_type: entityFilter !== 'all' ? entityFilter : undefined,
          action: actionFilter !== 'all' ? actionFilter : undefined,
          date_from: dateFrom || undefined,
          page,
          per_page: 25,
        }),
      ]);
      setMetrics(m);
      setLogs(res.data);
      setLastPage(res.meta.last_page);
      setTotal(res.meta.total);
    } catch (err) {
      console.error(err);
      setErrorMessage('Failed to load system audit logs.');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, entityFilter, actionFilter, dateFrom, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getActionBadge = (action: string) => {
    const lower = action.toLowerCase();
    if (lower.includes('delete') || lower.includes('deactivat')) {
      return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
    }
    if (lower.includes('create') || lower.includes('convert')) {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
    }
    if (lower.includes('login') || lower.includes('auth') || lower.includes('role')) {
      return 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300';
    }
    return 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300';
  };

  return (
    <AppShell
      title="System Audit Logs"
      subtitle="Ethiopian IT Park — Immutable Security, Auth & Field-Change History (SEC-006)"
      fullWidth
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">System Audit Logs</h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Browse who changed what, when, old vs. new values, and client IP addresses across all CRM entities.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {/* Metrics */}
        {metrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Total Audit Entries</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{metrics.total}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Events Today</div>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1 tabular-nums">{metrics.today}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Tracked Entity Types</div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{metrics.entity_types.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Distinct Actions</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{metrics.actions.length}</div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0f172a]/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search user, entity, action, IP, or value..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-slate-900 dark:text-white"
            >
              <option value="all">All Entities</option>
              {metrics?.entity_types.map((et) => (
                <option key={et} value={et}>{et}</option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-slate-900 dark:text-white"
            >
              <option value="all">All Actions</option>
              {metrics?.actions.map((act) => (
                <option key={act} value={act}>{act}</option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Field / Summary</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                      Loading audit logs...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                      No matching audit log entries found.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => {
                        setShowRawJson(false);
                        setSelectedLog(log);
                      }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-900/40 cursor-pointer"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        {log.user ? (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {log.user.first_name} {log.user.last_name}
                            </div>
                            <div className="text-[11px] text-slate-400">{log.user.email}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">System</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {log.entity_label || `${log.entity_type} #${log.entity_id}`}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getActionBadge(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-sm truncate text-slate-600 dark:text-slate-300">
                        {log.summary || (log.field_name ? `${log.field_name}: ${log.new_value || log.old_value || '—'}` : log.new_value || log.old_value || '—')}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{log.ip_address || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowRawJson(false);
                            setSelectedLog(log);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-600"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing page {page} of {lastPage} ({total} entries)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Audit Entry #{selectedLog.id} — {selectedLog.entity_label || `${selectedLog.entity_type} #${selectedLog.entity_id}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Action: <strong>{selectedLog.action}</strong>
                  {selectedLog.field_name ? ` • Field: ${selectedLog.field_name}` : ''}
                </p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              <div className="flex flex-wrap items-center gap-4 text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(selectedLog.created_at).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" />
                  IP: {selectedLog.ip_address || 'Unknown'}
                </span>
                {selectedLog.user && (
                  <span>
                    Actor: <strong>{selectedLog.user.first_name} {selectedLog.user.last_name}</strong> ({selectedLog.user.email})
                  </span>
                )}
              </div>

              {selectedLog.changes && selectedLog.changes.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
                        <th className="px-3.5 py-2">Field</th>
                        <th className="px-3.5 py-2">Previous Value</th>
                        <th className="px-3.5 py-2">New Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {selectedLog.changes.map((ch, idx) => (
                        <tr key={idx}>
                          <td className="px-3.5 py-2.5 font-semibold text-slate-800 dark:text-slate-200">{ch.field}</td>
                          <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400 break-words">{ch.old}</td>
                          <td className="px-3.5 py-2.5 font-medium text-emerald-700 dark:text-emerald-300 break-words">{ch.new}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  {showRawJson ? 'Hide Raw JSON' : 'Show Raw JSON'}
                </button>
              </div>

              {showRawJson && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Raw Old Value</div>
                    <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] overflow-x-auto whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300">
                      {formatValuePreview(selectedLog.old_value)}
                    </pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Raw New Value</div>
                    <pre className="p-3 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 text-[11px] overflow-x-auto whitespace-pre-wrap break-all text-slate-800 dark:text-emerald-200">
                      {formatValuePreview(selectedLog.new_value)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedLog.user_agent && (
                <div className="text-[11px] text-slate-400 break-all">
                  <strong>User Agent:</strong> {selectedLog.user_agent}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default AuditLogsPage;
