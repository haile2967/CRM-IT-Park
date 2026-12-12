import React, { useEffect, useState, useCallback } from 'react';
import {
  Briefcase,
  Trophy,
  Target,
  TrendingUp,
  Headphones,
  CalendarCheck,
  Users2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { dashboardService } from '../../services/dashboardService';
import type { DashboardOverview } from '../../types/dashboard';
import { SparklineKpiCard, type SparklineKpiCardProps } from '../../components/dashboard/SparklineKpiCard';
import { PipelineAreaChart } from '../../components/dashboard/PipelineAreaChart';
import { DealStagesDonut } from '../../components/dashboard/DealStagesDonut';
import { TopRepsTable } from '../../components/dashboard/TopRepsTable';
import { LeadSourcesChart } from '../../components/dashboard/LeadSourcesChart';
import { WidgetCard } from '../../components/dashboard/WidgetCard';
import { ActionFeedWidget, type FeedItem } from '../../components/dashboard/ActionFeedWidget';

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getOverview();
      setOverview(data);
    } catch (err) {
      console.error('Failed to load dashboard overview:', err);
      setError('Could not load live dashboard metrics.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const formatCurrency = (val: number = 0) => {
    if (val >= 1000000) return `ETB ${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `ETB ${(val / 1000).toFixed(1)}K`;
    return `ETB ${val.toLocaleString()}`;
  };

  const monthlyValues = overview.opportunities?.monthly_trend?.map((m) => m.value) || [10, 14, 12, 18, 22, 25];
  const monthlyWon = overview.opportunities?.monthly_trend?.map((m) => m.won_value) || [4, 6, 8, 9, 12, 15];
  const monthlyCounts = overview.opportunities?.monthly_trend?.map((m) => m.count) || [2, 3, 2, 4, 5, 6];

  // Role-adaptive Sparkline KPI Cards
  const kpiCards: SparklineKpiCardProps[] = [];

  if (overview.opportunities) {
    kpiCards.push(
      {
        label: 'Total Pipeline',
        value: formatCurrency(overview.opportunities.open_value),
        trendText: `${overview.opportunities.open_count} active deals`,
        trendPositive: true,
        accentColor: 'emerald',
        icon: Briefcase,
        sparkline: monthlyValues.some((v) => v > 0) ? monthlyValues : [8, 12, 11, 15, 18, 22],
        to: '/opportunities',
      },
      {
        label: 'Won This Month',
        value: formatCurrency(overview.opportunities.won_this_month_value ?? overview.opportunities.won_value),
        trendText: `${overview.opportunities.won_count} total won`,
        trendPositive: true,
        accentColor: 'teal',
        icon: Trophy,
        sparkline: monthlyWon.some((v) => v > 0) ? monthlyWon : [3, 5, 4, 7, 9, 12],
        to: '/opportunities',
      },
      {
        label: 'Win Rate',
        value: `${overview.opportunities.win_rate ?? 0}%`,
        trendText: `Forecast: ${formatCurrency(overview.opportunities.weighted_forecast)}`,
        trendPositive: (overview.opportunities.win_rate ?? 0) >= 25,
        accentColor: 'blue',
        icon: Target,
        sparkline: monthlyCounts.some((v) => v > 0) ? monthlyCounts : [4, 5, 6, 5, 7, 8],
        to: '/opportunities',
      },
      {
        label: 'Avg Deal Size',
        value: formatCurrency(overview.opportunities.avg_deal_size ?? 0),
        trendText: `${overview.opportunities.total_deals_count ?? 0} total deals`,
        trendPositive: true,
        accentColor: 'amber',
        icon: TrendingUp,
        sparkline: monthlyValues.some((v) => v > 0) ? monthlyValues : [14, 13, 15, 14, 16, 17],
        to: '/opportunities',
      }
    );
  } else {
    if (overview.tickets) {
      kpiCards.push(
        {
          label: 'Open Tickets',
          value: overview.tickets.open + overview.tickets.in_progress,
          trendText: `${overview.tickets.unassigned} unassigned`,
          trendPositive: overview.tickets.unassigned === 0,
          accentColor: 'teal',
          icon: Headphones,
          to: '/tickets',
        },
        {
          label: 'Escalated Tickets',
          value: overview.tickets.escalated,
          trendText: overview.tickets.escalated > 0 ? 'Needs attention' : 'All within SLA',
          trendPositive: overview.tickets.escalated === 0,
          accentColor: 'rose',
          icon: AlertTriangle,
          to: '/tickets',
        },
        {
          label: 'Resolved Tickets',
          value: overview.tickets.resolved,
          trendText: 'Completed requests',
          trendPositive: true,
          accentColor: 'emerald',
          icon: Trophy,
          to: '/tickets',
        }
      );
    }
    if (overview.activities && kpiCards.length < 4) {
      kpiCards.push({
        label: 'Planned Activities',
        value: overview.activities.planned,
        trendText: `${overview.activities.overdue} overdue`,
        trendPositive: overview.activities.overdue === 0,
        accentColor: 'blue',
        icon: CalendarCheck,
        to: '/activities',
      });
    }
    if (overview.leads && kpiCards.length < 4) {
      kpiCards.push({
        label: 'Active Leads',
        value: overview.leads.total,
        trendText: `${overview.leads.conversion_rate}% converted`,
        trendPositive: true,
        accentColor: 'purple',
        icon: Users2,
        to: '/leads',
      });
    }
  }

  const ticketItems: FeedItem[] =
    overview.tickets?.attention_list.map((t) => ({
      id: t.id,
      title: t.subject,
      subtitle: `${t.account?.organization_name || 'Tenant'} • ${t.assignee ? `${t.assignee.first_name} ${t.assignee.last_name}` : 'Unassigned'}`,
      badge: t.escalated ? 'Escalated' : t.priority,
      badgeTone: t.escalated || t.priority === 'Urgent' ? 'rose' : t.priority === 'High' ? 'amber' : 'cyan',
      meta: t.status.replace('_', ' '),
      to: '/tickets',
    })) || [];

  const activityItems: FeedItem[] =
    overview.activities?.upcoming.map((a) => ({
      id: a.id,
      title: a.subject,
      subtitle: a.account?.organization_name || a.lead?.name || a.activity_type,
      badge: a.priority,
      badgeTone: a.priority === 'urgent' || a.priority === 'high' ? 'amber' : 'cyan',
      meta: a.scheduled_at ? new Date(a.scheduled_at).toLocaleDateString() : 'Unscheduled',
      to: '/activities',
    })) || [];

  const eventItems: FeedItem[] =
    overview.programs_events?.upcoming_events.map((e) => ({
      id: e.id,
      title: e.event_name,
      subtitle: e.location || e.event_type,
      badge: `${e.registered_count}${e.capacity ? `/${e.capacity}` : ''} reg`,
      badgeTone: 'emerald',
      meta: new Date(e.start_datetime).toLocaleDateString(),
      to: '/events',
    })) || [];

  return (
    <AppShell
      title="CRM"
      subtitle="Manage your sales pipeline, deals, and team performance."
      fullWidth
    >
      <div className="space-y-6">
        {/* Minimal Typographic Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">CRM</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage your sales pipeline, deals, support health, and ecosystem performance.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchOverview}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Row 1: Sparkline KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading && kpiCards.length === 0
            ? [1, 2, 3, 4].map((i) => (
                <SparklineKpiCard key={i} label="Loading..." value="—" icon={Briefcase} isLoading />
              ))
            : kpiCards.map((card) => <SparklineKpiCard key={card.label} {...card} isLoading={isLoading} />)}
        </div>

        {/* Row 2: Pipeline Overview (2/3) + Deal Stages Donut (1/3) */}
        {overview.opportunities && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <PipelineAreaChart data={overview.opportunities.monthly_trend || []} isLoading={isLoading} />
            </div>
            <div>
              <DealStagesDonut stages={overview.opportunities.by_stage || []} isLoading={isLoading} />
            </div>
          </div>
        )}

        {/* Row 3: Top Team Performers (2/3) + Lead Sources (1/3) */}
        {(overview.opportunities || overview.leads) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {overview.opportunities && (
              <div className={overview.leads ? 'lg:col-span-2' : 'lg:col-span-3'}>
                <TopRepsTable reps={overview.opportunities.top_reps || []} isLoading={isLoading} />
              </div>
            )}
            {overview.leads && (
              <div className={overview.opportunities ? '' : 'lg:col-span-3'}>
                <LeadSourcesChart sources={overview.leads.by_source || []} isLoading={isLoading} />
              </div>
            )}
          </div>
        )}

        {/* Row 4: Support Queue, Activities & Upcoming Events */}
        {(overview.tickets || overview.activities || overview.programs_events) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {overview.tickets && (
              <WidgetCard
                title="Support Attention Queue"
                subtitle={`${overview.tickets.unassigned} unassigned • ${overview.tickets.escalated} escalated`}
                actionLabel="View tickets"
                actionTo="/tickets"
                isLoading={isLoading}
              >
                <ActionFeedWidget items={ticketItems} emptyMessage="No active support tickets." />
              </WidgetCard>
            )}

            {overview.activities && (
              <WidgetCard
                title="Upcoming Activities"
                subtitle={`${overview.activities.planned} planned • ${overview.activities.overdue} overdue`}
                actionLabel="View all"
                actionTo="/activities"
                isLoading={isLoading}
              >
                <ActionFeedWidget items={activityItems} emptyMessage="No scheduled activities." />
              </WidgetCard>
            )}

            {overview.programs_events && (
              <WidgetCard
                title="Upcoming Park Events"
                subtitle={`${overview.programs_events.active_programs} active programs • ${overview.programs_events.enrolled_participants} enrolled`}
                actionLabel="View events"
                actionTo="/events"
                isLoading={isLoading}
              >
                <ActionFeedWidget items={eventItems} emptyMessage="No upcoming scheduled events." />
              </WidgetCard>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
