import api from './api';

export interface CrmNotification {
  id: number;
  recipient_user_id: number | null;
  recipient_role_id: number | null;
  ticket_id: number | null;
  notification_type: string;
  title: string;
  message: string | null;
  is_read: boolean;
  sent_at: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsPayload {
  unread_count: number;
  notifications: CrmNotification[];
}

export const notificationService = {
  async list(): Promise<NotificationsPayload> {
    const res = await api.get<{ success: boolean; data: NotificationsPayload }>('/notifications');
    return res.data.data;
  },

  async markAsRead(id: number): Promise<CrmNotification> {
    const res = await api.patch<{ success: boolean; data: CrmNotification }>(`/notifications/${id}/read`);
    return res.data.data;
  },

  async markAllAsRead(): Promise<void> {
    await api.post('/notifications/read-all');
  },
};
