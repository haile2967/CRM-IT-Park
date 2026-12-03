import React from 'react';
import { useNavigate } from 'react-router-dom';

export interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  badgeText?: string;
  badgeTone?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'slate';
  icon: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
  iconBgClassName?: string;
  to?: string;
  isLoading?: boolean;
}

const BADGE_CLASSES: Record<NonNullable<KpiCardProps['badgeTone']>, string> = {
  cyan: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  badgeText,
  badgeTone = 'cyan',
  icon: Icon,
  iconClassName = 'text-cyan-600 dark:text-cyan-400',
  iconBgClassName = 'bg-cyan-50 dark:bg-cyan-950/40 border-cyan-100 dark:border-cyan-800/40',
  to,
  isLoading = false,
}) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => to && navigate(to)}
      className={`p-5 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs transition-all ${
        to ? 'cursor-pointer hover:border-cyan-400 dark:hover:border-cyan-500/60 hover:shadow-sm' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
            {label}
          </span>
          {isLoading ? (
            <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse mt-1" />
          ) : (
            <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
              {value}
            </div>
          )}
        </div>

        <div className={`p-2.5 rounded-xl border shrink-0 ${iconBgClassName}`}>
          <Icon className={`w-5 h-5 ${iconClassName}`} />
        </div>
      </div>

      {(badgeText || subtitle) && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
          {badgeText ? (
            <span className={`px-2 py-0.5 rounded-full font-semibold ${BADGE_CLASSES[badgeTone]}`}>
              {badgeText}
            </span>
          ) : (
            <span />
          )}
          {subtitle && <span className="text-slate-400 dark:text-slate-500 truncate">{subtitle}</span>}
        </div>
      )}
    </div>
  );
};
