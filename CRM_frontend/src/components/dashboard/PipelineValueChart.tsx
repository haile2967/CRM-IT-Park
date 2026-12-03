import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';

export interface StageChartDatum {
  name: string;
  count: number;
  value?: number;
  color?: string;
}

interface PipelineValueChartProps {
  data: StageChartDatum[];
  mode?: 'value' | 'count';
  height?: number;
  emptyMessage?: string;
}

const DEFAULT_COLORS = ['#06b6d4', '#0891b2', '#3b82f6', '#8b5cf6', '#10b981', '#f43f5e'];

export const PipelineValueChart: React.FC<PipelineValueChartProps> = ({
  data,
  mode = 'value',
  height = 260,
  emptyMessage = 'No pipeline data available yet.',
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        {emptyMessage}
      </div>
    );
  }

  const dataKey = mode === 'value' ? 'value' : 'count';

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -10, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#64748b"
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
            cursor={{ fill: 'rgba(6, 182, 212, 0.08)' }}
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#1e293b',
              borderRadius: '12px',
              color: '#f8fafc',
              fontSize: '12px',
            }}
            formatter={(val: unknown, _name: unknown, item: { payload?: StageChartDatum }) => {
              const num = Number(val || 0);
              const deals = item?.payload?.count ?? 0;
              return mode === 'value'
                ? [`ETB ${num.toLocaleString()} (${deals} deals)`, 'Stage Value']
                : [`${num} records`, 'Count'];
            }}
          />
          <Bar dataKey={dataKey} radius={[8, 8, 0, 0]} maxBarSize={48}>
            {data.map((entry, idx) => (
              <Cell key={entry.name} fill={entry.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
