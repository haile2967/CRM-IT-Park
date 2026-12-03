import React, { useEffect, useState, useCallback } from 'react';
import {
  Users2,
  Building2,
  Briefcase,
  Headphones,
  CalendarCheck,
  GraduationCap,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { useAuth } from '../../hooks/useAuth';
import { dashboardService } from '../../services/dashboardService';
import type { DashboardOverview } from '../../types/dashboard';
import { KpiCard, type KpiCardProps } from '../../components/dashboard/KpiCard';
import { WidgetCard } from '../../components/dashboard/WidgetCard';
import { PipelineValueChart } from '../../components/dashboard/PipelineValueChart';
import { ActionFeedWidget, type FeedItem } from '../../components/dashboard/ActionFeedWidget';

export default function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<DashboardOverview>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [oppChartMode, setOppChartMode] = useState<'value' | 'count'>('value');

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
    if (val >= 1000) return `ETB ${(val / 1000).toFixed(1)}k`;
    return `ETB ${val.toLocaleString()}`;
  };

  const displayName =
    user?.first_name && user.first_name.toLowerCase() !== 'system'
      ? `${user.first_name} ${user.last_name || ''}`.trim()
      : user?.full_name || 'System Administrator';

  // Role-adaptive KPI cards built from live overview slices
  const kpiCards: KpiCardProps[] = [];

  if (overview.leads) {
    kpiCards.push({
      label: 'Active Leads Pipeline',
      value: overview.leads.total,
      badgeText: `${overview.leads.conversion_rate}% converted`,
      badgeTone: 'cyan',
      subtitle: `${overview.leads.qualified} qualified`,
      icon: Users2,
      to: '/leads',
    });
  }

  if (overview.opportunities) {
    kpiCards.push({
      label: 'Open Pipeline Value',
      value: formatCurrency(overview.opportunities.open_value),
      badgeText: `${overview.opportunities.open_count} open deals`,
      badgeTone: 'amber',
      subtitle: `Forecast: ${formatCurrency(overview.opportunities.weighted_forecast)}`,
      icon: Briefcase,
      iconClassName: 'text-amber-600 dark:text-amber-400',
      iconBgClassName: 'bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-800/40',
      to: '/opportunities',
    });
  }

  if (overview.accounts) {
    kpiCards.push({
      label: 'Corporate Accounts',
      value: overview.accounts.total,
      badgeText: `${overview.accounts.by_type.length} categories`,
      badgeTone: 'emerald',
      subtitle: 'Active directory',
      icon: Building2,
      iconClassName: 'text-emerald-600 dark:text-emerald-400',
      iconBgClassName: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-800/40',
      to: '/accounts',
    });
  }

  if (overview.tickets) {
    const activeTickets = overview.tickets.open + overview.tickets.in_progress;
    kpiCards.push({
      label: 'Active Support Tickets',
      value: activeTickets,
      badgeText: overview.tickets.escalated > 0 ? `${overview.tickets.escalated} escalated` : `${overview.tickets.unassigned} unassigned`,
      badgeTone: overview.tickets.escalated > 0 ? 'rose' : 'purple',
      subtitle: `${overview.tickets.resolved} resolved`,
      icon: Headphones,
      iconClassName: 'text-purple-600 dark:text-purple-400',
      iconBgClassName: 'bg-purple-50 dark:bg-purple-950/40 border-purple-100 dark:border-purple-800/40',
      to: '/tickets',
    });
  }

  if (overview.activities && kpiCards.length < 4) {
    kpiCards.push({
      label: 'Planned Activities',
      value: overview.activities.planned,
      badgeText: overview.activities.overdue > 0 ? `${overview.activities.overdue} overdue` : 'On track',
      badgeTone: overview.activities.overdue > 0 ? 'rose' : 'cyan',
      subtitle: `${overview.activities.completed} completed`,
      icon: CalendarCheck,
      to: '/activities',
    });
  }

  if (overview.programs_events && kpiCards.length < 4) {
    kpiCards.push({
      label: 'Active Park Programs',
      value: overview.programs_events.active_programs,
      badgeText: `${overview.programs_events.enrolled_participants} enrolled`,
      badgeTone: 'emerald',
      subtitle: `${overview.programs_events.upcoming_events.length} upcoming events`,
      icon: GraduationCap,
      to: '/programs',
    });
  }

  // Chart datasets
  const oppStageData =
    overview.opportunities?.by_stage.map((s) => ({
      name: s.stage_name,
      count: s.deals_count,
      value: s.total_value,
      color: s.is_closed_won ? '#10b981' : s.is_closed_lost ? '#f43f5e' : undefined,
    })) || [];

  const leadFunnelData = overview.leads
    ? [
        { name: 'New', count: overview.leads.new, color: '#06b6d4' },
        { name: 'Contacted', count: overview.leads.contacted, color: '#3b82f6' },
        { name: 'Qualified', count: overview.leads.qualified, color: '#8b5cf6' },
        { name: 'Converted', count: overview.leads.converted, color: '#10b981' },
      ]
    : [];

  // Feed items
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

  const commItems: FeedItem[] =
    overview.communications?.recent.map((c) => ({
      id: c.id,
      title: c.subject || `${c.communication_type.replace('_', ' ')} log`,
      subtitle: `${c.account?.organization_name || 'General'} • ${c.user ? `${c.user.first_name} ${c.user.last_name}` : ''}`,
      badge: c.direction,
      badgeTone: c.direction === 'inbound' ? 'purple' : 'cyan',
      meta: new Date(c.communication_at).toLocaleDateString(),
      to: '/communications',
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
      title="Executive Dashboard"
      subtitle="Ethiopian IT Park CRM — Live Pipeline, Support & Ecosystem Overview"
      fullWidth
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {displayName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live operational metrics scoped to your role ({user?.role?.role_name || 'Staff'}).
            </p>
          </div>

          <button
            type="button"
            onClick={fetchOverview}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Live Data</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Role-Adaptive KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading && kpiCards.length === 0
            ? [1, 2, 3, 4].map((i) => (
                <KpiCard key={i} label="Loading..." value="—" icon={Users2} isLoading />
              ))
            : kpiCards.map((card) => <KpiCard key={card.label} {...card} isLoading={isLoading} />)}
        </div>

        {/* Charts Row */}
        {(overview.opportunities || overview.leads) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {overview.opportunities && (
              <WidgetCard
                title="Opportunity Pipeline by Stage"
                subtitle={`Won revenue: ${formatCurrency(overview.opportunities.won_value)} (${overview.opportunities.won_count} deals)`}
                actionLabel="Open Pipeline"
                actionTo="/opportunities"
                isLoading={isLoading}
                className={overview.leads ? 'lg:col-span-2' : 'lg:col-span-3'}
              >
                <div className="flex items-center justify-end gap-1.5 mb-3">
                  <button
                    type="button"
                    onClick={() => setOppChartMode('value')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      oppChartMode === 'value'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Value (ETB)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOppChartMode('count')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      oppChartMode === 'count'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Deal Count
                  </button>
                </div>
                <PipelineValueChart data={oppStageData} mode={oppChartMode} />
              </WidgetCard>
            )}

            {overview.leads && (
              <WidgetCard
                title="Lead Conversion Funnel"
                subtitle={`${overview.leads.total} total leads • ${overview.leads.conversion_rate}% converted`}
                actionLabel="View Leads"
                actionTo="/leads"
                isLoading={isLoading}
                className={overview.opportunities ? '' : 'lg:col-span-3'}
              >
                <PipelineValueChart data={leadFunnelData} mode="count" height={288} />
              </WidgetCard>
            )}
          </div>
        )}

        {/* Actionable Live Feeds */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {overview.tickets && (
            <WidgetCard
              title="Tickets Needing Attention"
              subtitle={`${overview.tickets.unassigned} unassigned • ${overview.tickets.escalated} escalated`}
              actionLabel="Support Queue"
              actionTo="/tickets"
              isLoading={isLoading}
            >
              <ActionFeedWidget items={ticketItems} emptyMessage="No open or escalated support tickets." />
            </WidgetCard>
          )}

          {overview.activities && (
            <WidgetCard
              title="Upcoming Activities & Tasks"
              subtitle={`${overview.activities.planned} planned • ${overview.activities.overdue} overdue`}
              actionLabel="All Activities"
              actionTo="/activities"
              isLoading={isLoading}
            >
              <ActionFeedWidget items={activityItems} emptyMessage="No planned activities or follow-ups." />
            </WidgetCard>
          )}

          {overview.communications && (
            <WidgetCard
              title="Recent Customer Communications"
              subtitle={`${overview.communications.total} total interaction logs`}
              actionLabel="Communication Log"
              actionTo="/communications"
              isLoading={isLoading}
            >
              <ActionFeedWidget items={commItems} emptyMessage="No communications logged yet." />
            </WidgetCard>
          )}

          {overview.programs_events && (
            <WidgetCard
              title="Upcoming Park Events & Cohorts"
              subtitle={`${overview.programs_events.active_programs} active programs • ${overview.programs_events.enrolled_participants} enrolled`}
              actionLabel="View Events"
              actionTo="/events"
              isLoading={isLoading}
            >
              <ActionFeedWidget items={eventItems} emptyMessage="No upcoming scheduled events." />
            </WidgetCard>
          )}
        </div>
      </div>
    </AppShell>
  );
}
