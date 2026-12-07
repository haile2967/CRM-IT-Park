import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { DashboardMonthlyPoint } from '../../types/dashboard';

interface PipelineAreaChartProps {
  data: DashboardMonthlyPoint[];
  isLoading?: boolean;
}

export const PipelineAreaChart: React.FC<PipelineAreaChartProps> = ({ data, isLoading = false }) => {
  const [mode, setMode] = useState<'value' | 'count'>('value');

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pipeline Overview</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monthly pipeline performance over the last 6 months
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-0.5 border border-slate-200/70 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMode('value')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              mode === 'value'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Value
          </button>
          <button
            type="button"
            onClick={() => setMode('count')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              mode === 'count'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Count
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="pipelineAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
              <XAxis
                dataKey="month"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val: number) =>
                  mode === 'value'
                    ? val >= 1000000
                      ? `${(val / 1000000).toFixed(1)}M`
                      : val >= 1000
                      ? `${Math.round(val / 1000)}k`
                      : String(val)
                    : String(val)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  borderRadius: '12px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
                formatter={(val: unknown) => {
                  const num = Number(val || 0);
                  return mode === 'value'
                    ? [`ETB ${num.toLocaleString()}`, 'Pipeline Value']
                    : [`${num} deals`, 'Deals Created'];
                }}
              />
              <Area
                type="monotone"
                dataKey={mode}
                stroke="#059669"
                strokeWidth={2}
                fill="url(#pipelineAreaFill)"
                activeDot={{ r: 5, fill: '#059669', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
