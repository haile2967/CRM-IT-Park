import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { DashboardStageItem } from '../../types/dashboard';

interface DealStagesDonutProps {
  stages: DashboardStageItem[];
  isLoading?: boolean;
}

const STAGE_COLORS = ['#059669', '#0d9488', '#2563eb', '#d97706', '#8b5cf6', '#f43f5e'];

export const DealStagesDonut: React.FC<DealStagesDonutProps> = ({ stages, isLoading = false }) => {
  const totalDeals = stages.reduce((sum, s) => sum + s.deals_count, 0);

  const chartData = stages.map((s, idx) => ({
    name: s.stage_name,
    value: s.deals_count,
    amount: s.total_value,
    color: s.is_closed_won
      ? '#d97706'
      : s.is_closed_lost
      ? '#8b5cf6'
      : STAGE_COLORS[idx % STAGE_COLORS.length],
  }));

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
      <div>
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Deal Stages</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Distribution of active & closed deals</p>
      </div>

      {isLoading ? (
        <div className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse my-4" />
      ) : (
        <>
          <div className="relative h-44 w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={totalDeals > 0 ? chartData : [{ name: 'No Deals', value: 1, color: '#e2e8f0' }]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={totalDeals > 0 ? 3 : 0}
                  stroke="none"
                >
                  {(totalDeals > 0 ? chartData : [{ color: '#e2e8f0' }]).map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                {totalDeals > 0 && (
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown, name: unknown) => [`${val} deals`, String(name)]}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{totalDeals}</span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">Deals</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {chartData.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 dark:text-slate-300 truncate">{item.name}</span>
                </div>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
