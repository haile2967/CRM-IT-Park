export type ProgramType = 'Incubation' | 'Training' | 'Workshop' | 'Accelerator' | 'Advisory';
export type ApplicationStatus = 'Applied' | 'Accepted/Enrolled' | 'Completed' | 'Withdrawn';
export type EventType = 'Demo Day' | 'Workshop' | 'Summit' | 'Networking' | 'Training' | 'Other';
export type EventStatus = 'scheduled' | 'ongoing' | 'completed' | 'cancelled';
export type RegistrationStatus = 'registered' | 'confirmed' | 'attended' | 'cancelled' | 'no_show';

export interface Program {
  id: number;
  program_name: string;
  program_type: ProgramType | string;
  is_commercial: boolean;
  description: string | null;
  eligibility_criteria: string | null;
  start_date: string | null;
  end_date: string | null;
  capacity: number | null;
  is_active: boolean;
  coordinator_user_id: number | null;
  coordinator?: { id: number; first_name: string; last_name: string; email: string } | null;
  applications_count?: number;
  enrolled_count?: number;
  completed_count?: number;
  events_count?: number;
  applications?: ProgramApplication[];
  events?: ParkEvent[];
  created_at?: string;
}

export interface ProgramApplication {
  id: number;
  program_id: number;
  account_id: number;
  contact_id: number | null;
  opportunity_id: number | null;
  application_date: string;
  status: ApplicationStatus;
  progress_notes: string | null;
  engagement_notes: string | null;
  review_notes: string | null;
  reviewed_by_user_id: number | null;
  reviewed_at: string | null;
  completed_at: string | null;
  withdrawn_at: string | null;
  program?: Pick<Program, 'id' | 'program_name' | 'program_type' | 'is_commercial'>;
  account?: { id: number; organization_name: string; industry?: string; location?: string };
  contact?: { id: number; first_name: string; last_name: string; email?: string; phone?: string; role_title?: string } | null;
  opportunity?: { id: number; status: string; value: number; stage?: { id: number; stage_name: string } | null } | null;
  reviewer?: { id: number; first_name: string; last_name: string } | null;
}

export interface ProgramMetrics {
  total_programs: number;
  active_programs: number;
  total_applications: number;
  enrolled: number;
  completed: number;
}

export interface ParkEvent {
  id: number;
  program_id: number | null;
  event_name: string;
  event_type: EventType | string;
  description: string | null;
  start_datetime: string;
  end_datetime: string | null;
  location: string | null;
  meeting_url: string | null;
  capacity: number | null;
  is_public: boolean;
  status: EventStatus;
  organizer_user_id: number | null;
  program?: Pick<Program, 'id' | 'program_name' | 'program_type'> | null;
  organizer?: { id: number; first_name: string; last_name: string; email: string } | null;
  registered_count?: number;
  attended_count?: number;
  registrations?: EventRegistration[];
}

export interface EventRegistration {
  id: number;
  event_id: number;
  account_id: number;
  contact_id: number | null;
  registration_status: RegistrationStatus;
  registered_at: string;
  attended_at: string | null;
  notes: string | null;
  event?: Pick<ParkEvent, 'id' | 'event_name' | 'event_type' | 'start_datetime' | 'location' | 'status'>;
  account?: { id: number; organization_name: string; industry?: string; location?: string };
  contact?: { id: number; first_name: string; last_name: string; email?: string; phone?: string; role_title?: string } | null;
}

export interface EventMetrics {
  total_events: number;
  upcoming_events: number;
  total_registrations: number;
  attended: number;
}
