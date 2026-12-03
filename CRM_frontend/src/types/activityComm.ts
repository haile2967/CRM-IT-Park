export type ActivityType = 'call' | 'meeting' | 'email' | 'task' | string;
export type ActivityStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';
export type ActivityPriority = 'low' | 'medium' | 'high' | 'urgent';

export type CommunicationType = 'email' | 'call' | 'message' | 'meeting_note';
export type CommunicationDirection = 'outbound' | 'inbound';

export interface ActivityRecord {
  id: number;
  assigned_user_id: number | null;
  lead_id: number | null;
  account_id: number | null;
  contact_id: number | null;
  opportunity_id: number | null;
  activity_type: ActivityType;
  subject: string;
  description: string | null;
  scheduled_at: string | null;
  completed_at: string | null;
  reminder_at: string | null;
  status: ActivityStatus;
  priority: ActivityPriority;
  created_at: string;
  user?: { id: number; first_name: string; last_name: string; email?: string } | null;
  account?: { id: number; organization_name: string } | null;
  contact?: { id: number; first_name: string; last_name: string } | null;
  lead?: { id: number; name: string; organization?: string } | null;
  opportunity?: { id: number; status: string; value?: number } | null;
}

export interface ActivityMetrics {
  planned: number;
  due_today: number;
  overdue: number;
  completed: number;
}

export interface CommunicationRecord {
  id: number;
  account_id: number | null;
  contact_id: number | null;
  lead_id: number | null;
  opportunity_id: number | null;
  activity_id: number | null;
  created_by_user_id: number;
  communication_type: CommunicationType;
  direction: CommunicationDirection;
  subject: string | null;
  content: string;
  outcome: string | null;
  communication_at: string;
  created_at: string;
  user?: { id: number; first_name: string; last_name: string; email?: string } | null;
  account?: { id: number; organization_name: string } | null;
  contact?: { id: number; first_name: string; last_name: string; email?: string; phone?: string } | null;
  lead?: { id: number; name: string; organization?: string } | null;
  opportunity?: { id: number; status: string; value?: number } | null;
}
