import apiClient from './api';

export interface BusinessHourItem {
  id?: number;
  calendar_id?: number;
  day_of_week: number;
  start_time: string | null;
  end_time: string | null;
  is_working_day: boolean;
}

export interface BusinessHolidayItem {
  id: number;
  calendar_id: number;
  holiday_date: string;
  holiday_name: string;
}

export interface BusinessHoursCalendar {
  id: number;
  calendar_name: string;
  timezone: string;
  is_active: boolean;
  hours: BusinessHourItem[];
  holidays: BusinessHolidayItem[];
}

export const businessHoursService = {
  async getCalendar(): Promise<BusinessHoursCalendar> {
    const res = await apiClient.get<{ success: boolean; data: BusinessHoursCalendar }>('/business-hours');
    return res.data.data;
  },

  async updateSchedule(payload: {
    calendar_name: string;
    timezone: string;
    hours: BusinessHourItem[];
  }): Promise<BusinessHoursCalendar> {
    const res = await apiClient.put<{ success: boolean; data: BusinessHoursCalendar }>('/business-hours', payload);
    return res.data.data;
  },

  async addHoliday(payload: { holiday_date: string; holiday_name: string }): Promise<BusinessHoursCalendar> {
    const res = await apiClient.post<{ success: boolean; data: BusinessHoursCalendar }>(
      '/business-hours/holidays',
      payload
    );
    return res.data.data;
  },

  async removeHoliday(holidayId: number): Promise<BusinessHoursCalendar> {
    const res = await apiClient.delete<{ success: boolean; data: BusinessHoursCalendar }>(
      `/business-hours/holidays/${holidayId}`
    );
    return res.data.data;
  },
};
