import api from './api';
import type { CommunicationRecord } from '../types/activityComm';

export const communicationService = {
  async getCommunications(params?: Record<string, string | number | undefined>): Promise<CommunicationRecord[]> {
    const res = await api.get<{ success: boolean; data: CommunicationRecord[] }>('/communications', { params });
    return res.data.data;
  },

  async createCommunication(payload: Partial<CommunicationRecord>): Promise<CommunicationRecord> {
    const res = await api.post<{ success: boolean; data: CommunicationRecord }>('/communications', payload);
    return res.data.data;
  },

  async updateCommunication(id: number, payload: Partial<CommunicationRecord>): Promise<CommunicationRecord> {
    const res = await api.put<{ success: boolean; data: CommunicationRecord }>(`/communications/${id}`, payload);
    return res.data.data;
  },

  async deleteCommunication(id: number): Promise<void> {
    await api.delete(`/communications/${id}`);
  },
};
