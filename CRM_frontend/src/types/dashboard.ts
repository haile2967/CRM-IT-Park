export interface DashboardLeadSummary {
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  converted: number;
  unqualified: number;
  conversion_rate: number;
  by_source?: Array<{ name: string; count: number }>;
}

export interface DashboardStageItem {
  stage_id: number;
  stage_name: string;
  deals_count: number;
  total_value: number;
  is_closed_won: boolean;
  is_closed_lost: boolean;
}

export interface DashboardMonthlyPoint {
  month: string;
  value: number;
  count: number;
  won_value: number;
}

export interface DashboardTopRep {
  user_id: number;
  name: string;
  initials: string;
  role: string;
  won_count: number;
  total_deals: number;
  revenue: number;
  win_rate: number;
}

export interface DashboardOpportunitySummary {
  open_count: number;
  open_value: number;
  total_pipeline_value?: number;
  total_deals_count?: number;
  weighted_forecast: number;
  won_count: number;
  won_value: number;
  won_this_month_value?: number;
  won_this_month_count?: number;
  win_rate?: number;
  avg_deal_size?: number;
  by_stage: DashboardStageItem[];
  monthly_trend?: DashboardMonthlyPoint[];
  top_reps?: DashboardTopRep[];
}

export interface DashboardAccountSummary {
  total: number;
  by_type: Array<{ type_name: string; count: number }>;
}

export interface DashboardTicketSummary {
  open: number;
  in_progress: number;
  resolved: number;
  unassigned: number;
  escalated: number;
  attention_list: Array<{
    id: number;
    subject: string;
    priority: string;
    status: string;
    escalated: boolean;
    account?: { id: number; organization_name: string } | null;
    assignee?: { id: number; first_name: string; last_name: string } | null;
    created_at: string;
  }>;
}

export interface DashboardActivitySummary {
  planned: number;
  overdue: number;
  completed: number;
  upcoming: Array<{
    id: number;
    activity_type: string;
    subject: string;
    status: string;
    priority: string;
    scheduled_at: string | null;
    account?: { id: number; organization_name: string } | null;
    lead?: { id: number; name: string } | null;
  }>;
}

export interface DashboardCommunicationSummary {
  total: number;
  recent: Array<{
    id: number;
    communication_type: string;
    direction: string;
    subject: string | null;
    outcome: string | null;
    communication_at: string;
    account?: { id: number; organization_name: string } | null;
    user?: { id: number; first_name: string; last_name: string } | null;
  }>;
}

export interface DashboardProgramsEventsSummary {
  active_programs: number;
  enrolled_participants: number;
  upcoming_events: Array<{
    id: number;
    event_name: string;
    event_type: string;
    start_datetime: string;
    location: string | null;
    capacity: number | null;
    registered_count: number;
  }>;
}

export interface DashboardOverview {
  leads?: DashboardLeadSummary;
  opportunities?: DashboardOpportunitySummary;
  accounts?: DashboardAccountSummary;
  tickets?: DashboardTicketSummary;
  activities?: DashboardActivitySummary;
  communications?: DashboardCommunicationSummary;
  programs_events?: DashboardProgramsEventsSummary;
}
