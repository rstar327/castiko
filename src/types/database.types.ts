export interface DbProfile {
  id: string;
  created_at: string;
  updated_at: string;
  username: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  height?: number;
  location?: string;
  screen_age_min?: number;
  screen_age_max?: number;
  skills?: string[];
  languages?: string[];
  education?: string;
  introduction?: string;
  social?: {
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    website?: string;
  };
  is_profile_complete: boolean;
  is_profile_public: boolean;
  profile_image?: string;
  photos?: string[];
} 