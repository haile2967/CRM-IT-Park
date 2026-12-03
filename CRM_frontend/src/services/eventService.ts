import api from './api';
import type { EventMetrics, EventRegistration, ParkEvent } from '../types/programEvent';

export const eventService = {
  async getMetrics(): Promise<EventMetrics> {
    const res = await api.get<{ success: boolean; data: EventMetrics }>('/events/metrics');
    return res.data.data;
  },

  async getEvents(params?: Record<string, string | number | undefined>): Promise<ParkEvent[]> {
    const res = await api.get<{ success: boolean; data: ParkEvent[] }>('/events', { params });
    return res.data.data;
  },

  async getEvent(id: number): Promise<ParkEvent> {
    const res = await api.get<{ success: boolean; data: ParkEvent }>(`/events/${id}`);
    return res.data.data;
  },

  async createEvent(payload: Partial<ParkEvent>): Promise<ParkEvent> {
    const res = await api.post<{ success: boolean; data: ParkEvent }>('/events', payload);
    return res.data.data;
  },

  async updateEvent(id: number, payload: Partial<ParkEvent>): Promise<ParkEvent> {
    const res = await api.put<{ success: boolean; data: ParkEvent }>(`/events/${id}`, payload);
    return res.data.data;
  },

  async deleteEvent(id: number): Promise<void> {
    await api.delete(`/events/${id}`);
  },

  async register(
    eventId: number,
    payload: {
      account_id: number;
      contact_id?: number;
      registration_status?: string;
      notes?: string;
    }
  ): Promise<EventRegistration> {
    const res = await api.post<{ success: boolean; data: EventRegistration }>(`/events/${eventId}/register`, payload);
    return res.data.data;
  },

  async updateRegistration(
    registrationId: number,
    payload: Partial<Pick<EventRegistration, 'registration_status' | 'notes'>>
  ): Promise<EventRegistration> {
    const res = await api.put<{ success: boolean; data: EventRegistration }>(`/event-registrations/${registrationId}`, payload);
    return res.data.data;
  },

  async deleteRegistration(registrationId: number): Promise<void> {
    await api.delete(`/event-registrations/${registrationId}`);
  },
};
