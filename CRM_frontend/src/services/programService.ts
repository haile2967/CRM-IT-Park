import api from './api';
import type { Program, ProgramApplication, ProgramMetrics } from '../types/programEvent';

export const programService = {
  async getMetrics(): Promise<ProgramMetrics> {
    const res = await api.get<{ success: boolean; data: ProgramMetrics }>('/programs/metrics');
    return res.data.data;
  },

  async getPrograms(params?: Record<string, string | boolean | undefined>): Promise<Program[]> {
    const res = await api.get<{ success: boolean; data: Program[] }>('/programs', { params });
    return res.data.data;
  },

  async getProgram(id: number): Promise<Program> {
    const res = await api.get<{ success: boolean; data: Program }>(`/programs/${id}`);
    return res.data.data;
  },

  async createProgram(payload: Partial<Program>): Promise<Program> {
    const res = await api.post<{ success: boolean; data: Program }>('/programs', payload);
    return res.data.data;
  },

  async updateProgram(id: number, payload: Partial<Program>): Promise<Program> {
    const res = await api.put<{ success: boolean; data: Program }>(`/programs/${id}`, payload);
    return res.data.data;
  },

  async deleteProgram(id: number): Promise<void> {
    await api.delete(`/programs/${id}`);
  },

  async apply(
    programId: number,
    payload: {
      account_id: number;
      contact_id?: number;
      opportunity_id?: number;
      create_opportunity?: boolean;
      estimated_value?: number;
      application_date?: string;
      status?: string;
      progress_notes?: string;
      engagement_notes?: string;
    }
  ): Promise<ProgramApplication> {
    const res = await api.post<{ success: boolean; data: ProgramApplication }>(`/programs/${programId}/apply`, payload);
    return res.data.data;
  },

  async updateApplication(
    applicationId: number,
    payload: Partial<Pick<ProgramApplication, 'status' | 'contact_id' | 'opportunity_id' | 'progress_notes' | 'engagement_notes' | 'review_notes'>>
  ): Promise<ProgramApplication> {
    const res = await api.put<{ success: boolean; data: ProgramApplication }>(`/program-applications/${applicationId}`, payload);
    return res.data.data;
  },

  async deleteApplication(applicationId: number): Promise<void> {
    await api.delete(`/program-applications/${applicationId}`);
  },
};
