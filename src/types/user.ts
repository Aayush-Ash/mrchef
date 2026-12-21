export interface SessionUser {
  id: string;
  /** guest = signed cookie session on this browser; supabase = Supabase Auth account. */
  kind: 'guest' | 'supabase';
  email?: string | null;
}

export type AllergySeverity = 'mild' | 'moderate' | 'severe';

export interface UserProfile {
  user_id: string;
  display_name: string | null;
  /** Hard constraints: always applied to every recipe, whatever the request says. */
  allergies: string[];
  allergy_severity: AllergySeverity;
  diet: string | null;
  goals: string[];
  dislikes: string[];
  household_size: number;
  updated_at: string;
}
