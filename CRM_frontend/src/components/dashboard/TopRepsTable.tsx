import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { DashboardTopRep } from '../../types/dashboard';

interface TopRepsTableProps {
  reps: DashboardTopRep[];
  isLoading?: boolean;
}

export const TopRepsTable: React.FC<TopRepsTableProps> = ({ reps, isLoading = false }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Top Team Performers</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Deal volume & win rate across BDOs
          </p>
        </div>

        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500"
        >
          <span>View all</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
      ) : reps.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          No assigned opportunity owners yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                <th className="pb-2.5 pr-3 font-medium">#</th>
                <th className="pb-2.5 pr-4 font-medium">Rep</th>
                <th className="pb-2.5 pr-4 font-medium text-right">Won</th>
                <th className="pb-2.5 pr-4 font-medium text-right">Pipeline / Rev</th>
                <th className="pb-2.5 font-medium text-right">Win Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {reps.map((rep, idx) => (
                <tr key={rep.user_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <td className="py-3 pr-3 text-slate-400 font-medium tabular-nums">{idx + 1}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-[10px] font-bold shrink-0">
                        {rep.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{rep.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{rep.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-right font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {rep.won_count}
                  </td>
                  <td className="py-3 pr-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                    ETB {rep.revenue.toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2 justify-end">
                      <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                          style={{ width: `${Math.min(100, Math.max(0, rep.win_rate))}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 w-8 text-right tabular-nums">
                        {rep.win_rate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
