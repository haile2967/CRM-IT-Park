import api from './api';
import type { DashboardOverview } from '../types/dashboard';

export const dashboardService = {
  async getOverview(): Promise<DashboardOverview> {
    const res = await api.get<{ success: boolean; data: DashboardOverview }>('/dashboard/overview');
    return res.data.data;
  },
};
