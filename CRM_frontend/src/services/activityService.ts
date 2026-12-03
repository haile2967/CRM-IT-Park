import api from './api';
import type { ActivityMetrics, ActivityRecord } from '../types/activityComm';

export const activityService = {
  async getMetrics(): Promise<ActivityMetrics> {
    const res = await api.get<{ success: boolean; data: ActivityMetrics }>('/activities/metrics');
    return res.data.data;
  },

  async getActivities(params?: Record<string, string | number | undefined>): Promise<ActivityRecord[]> {
    const res = await api.get<{ success: boolean; data: ActivityRecord[] }>('/activities', { params });
    return res.data.data;
  },

  async createActivity(payload: Partial<ActivityRecord>): Promise<ActivityRecord> {
    const res = await api.post<{ success: boolean; data: ActivityRecord }>('/activities', payload);
    return res.data.data;
  },

  async updateActivity(id: number, payload: Partial<ActivityRecord>): Promise<ActivityRecord> {
    const res = await api.put<{ success: boolean; data: ActivityRecord }>(`/activities/${id}`, payload);
    return res.data.data;
  },

  async completeActivity(id: number): Promise<ActivityRecord> {
    const res = await api.patch<{ success: boolean; data: ActivityRecord }>(`/activities/${id}/complete`);
    return res.data.data;
  },

  async deleteActivity(id: number): Promise<void> {
    await api.delete(`/activities/${id}`);
  },
};
