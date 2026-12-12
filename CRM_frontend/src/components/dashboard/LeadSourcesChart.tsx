import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface LeadSourcesChartProps {
  sources: Array<{ name: string; count: number }>;
  isLoading?: boolean;
}

export const LeadSourcesChart: React.FC<LeadSourcesChartProps> = ({ sources, isLoading = false }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Lead Sources</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Where your leads come from</p>
      </div>

      {isLoading ? (
        <div className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
      ) : sources.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          No lead source data yet.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sources} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={96}
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(13, 148, 136, 0.06)' }}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(val: unknown) => [`${val} leads`, 'Count']}
              />
              <Bar dataKey="count" fill="#0d9488" radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
