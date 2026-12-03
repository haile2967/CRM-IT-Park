import React from 'react';
import { useNavigate } from 'react-router-dom';

export interface FeedItem {
  id: string | number;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'slate';
  meta?: string;
  to?: string;
}

interface ActionFeedWidgetProps {
  items: FeedItem[];
  emptyMessage: string;
}

const BADGE_STYLES: Record<NonNullable<FeedItem['badgeTone']>, string> = {
  cyan: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export const ActionFeedWidget: React.FC<ActionFeedWidgetProps> = ({ items, emptyMessage }) => {
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center py-8 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div
          key={item.id}
          onClick={() => item.to && navigate(item.to)}
          className={`p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80 flex items-start justify-between gap-3 text-xs ${
            item.to ? 'cursor-pointer hover:border-cyan-400 dark:hover:border-cyan-500/50 transition-colors' : ''
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{item.title}</div>
            {item.subtitle && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</div>
            )}
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            {item.badge && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${BADGE_STYLES[item.badgeTone || 'slate']}`}>
                {item.badge}
              </span>
            )}
            {item.meta && <span className="text-[10px] text-slate-400 whitespace-nowrap">{item.meta}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};
