import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface WidgetCardProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  isLoading?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const WidgetCard: React.FC<WidgetCardProps> = ({
  title,
  subtitle,
  actionLabel,
  actionTo,
  isLoading = false,
  children,
  className = '',
}) => {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs p-5 flex flex-col ${className}`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>

        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3 flex-1">
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          <div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col">{children}</div>
      )}
    </div>
  );
};
