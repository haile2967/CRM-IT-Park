import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface SparklineKpiCardProps {
  label: string;
  value: string | number;
  trendText?: string;
  trendPositive?: boolean;
  accentColor?: 'emerald' | 'teal' | 'blue' | 'amber' | 'rose' | 'purple';
  icon: React.ComponentType<{ className?: string }>;
  sparkline?: number[];
  to?: string;
  isLoading?: boolean;
}

const ACCENT_MAP = {
  emerald: {
    stroke: '#10b981',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
    trend: 'text-emerald-600 dark:text-emerald-400',
  },
  teal: {
    stroke: '#0d9488',
    iconBg: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400',
    trend: 'text-teal-600 dark:text-teal-400',
  },
  blue: {
    stroke: '#3b82f6',
    iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400',
    trend: 'text-blue-600 dark:text-blue-400',
  },
  amber: {
    stroke: '#f59e0b',
    iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
    trend: 'text-amber-600 dark:text-amber-400',
  },
  rose: {
    stroke: '#f43f5e',
    iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400',
    trend: 'text-rose-600 dark:text-rose-400',
  },
  purple: {
    stroke: '#8b5cf6',
    iconBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400',
    trend: 'text-purple-600 dark:text-purple-400',
  },
};

export const SparklineKpiCard: React.FC<SparklineKpiCardProps> = ({
  label,
  value,
  trendText,
  trendPositive = true,
  accentColor = 'emerald',
  icon: Icon,
  sparkline = [12, 16, 14, 19, 22, 26],
  to,
  isLoading = false,
}) => {
  const navigate = useNavigate();
  const theme = ACCENT_MAP[accentColor];
  const gradientId = `spark-${accentColor}-${label.replace(/\s+/g, '-').toLowerCase()}`;
  const chartData = sparkline.map((v, idx) => ({ idx, v }));

  return (
    <div
      onClick={() => to && navigate(to)}
      className={`relative overflow-hidden rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all flex flex-col justify-between ${
        to ? 'cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm' : ''
      }`}
    >
      <div className="p-5 pb-2 flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
            {label}
          </span>
          {isLoading ? (
            <div className="h-8 w-24 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
              {value}
            </div>
          )}

          {trendText && !isLoading && (
            <div
              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                trendPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {trendPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              <span>{trendText}</span>
            </div>
          )}
        </div>

        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${theme.iconBg}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="h-9 w-full mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.stroke} stopOpacity={0.22} />
                <stop offset="100%" stopColor={theme.stroke} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={theme.stroke}
              strokeWidth={1.75}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
