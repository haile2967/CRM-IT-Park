import api from './api';

export interface AuditLogChange {
  field: string;
  old: string;
  new: string;
}

export interface AuditLogEntry {
  id: number;
  user_id: number | null;
  entity_type: string;
  entity_id: number;
  entity_label?: string;
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  changes?: AuditLogChange[];
  summary?: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  user?: { id: number; first_name: string; last_name: string; email: string } | null;
}

export interface AuditLogMetrics {
  total: number;
  today: number;
  entity_types: string[];
  actions: string[];
}

export interface AuditLogResponse {
  data: AuditLogEntry[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const auditLogService = {
  async getMetrics(): Promise<AuditLogMetrics> {
    const res = await api.get<{ success: boolean; data: AuditLogMetrics }>('/audit-logs/metrics');
    return res.data.data;
  },

  async getLogs(params?: Record<string, string | number | undefined>): Promise<AuditLogResponse> {
    const res = await api.get<{ success: boolean; data: AuditLogEntry[]; meta: AuditLogResponse['meta'] }>('/audit-logs', {
      params,
    });
    return { data: res.data.data, meta: res.data.meta };
  },
};
