import { createClient } from '@supabase/supabase-js';
import { config } from './config';

export const supabase = createClient(config.supabase.url, config.supabase.anonKey);

// Database Types
export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  user_type: 'citizen' | 'admin';
  team_id?: string;
  created_at: string;
  updated_at: string;
}

export interface EmergencyTeam {
  id: string;
  name: string;
  type: 'police' | 'rescue' | 'fire';
  latitude: number;
  longitude: number;
  hotline: string;
  address: string;
  created_at: string;
}

export interface CallLog {
  id: string;
  citizen_id: string;
  team_id: string;
  start_time: string;
  end_time?: string;
  duration?: number;
  status: 'ongoing' | 'completed' | 'missed';
  created_at: string;
}

export interface Bookmark {
  id: string;
  citizen_id: string;
  name: string;
  latitude: number;
  longitude: number;
  address?: string;
  created_at: string;
}

export interface Report {
  id: string;
  team_id: string;
  month: string;
  year: number;
  total_calls: number;
  completed_calls: number;
  missed_calls: number;
  average_duration: number;
  created_at: string;
}
