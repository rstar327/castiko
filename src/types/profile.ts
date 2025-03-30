import { Database } from '@/integrations/supabase/types';

export interface SocialLinks {
  instagram?: string | null;
  facebook?: string | null;
  imdb?: string | null;
  website?: string | null;
  introduction_video?: string | null;
  date_of_birth?: string | null;
  additional_videos?: Array<{
    platform: 'youtube' | 'instagram';
    url: string;
  }> | null;
}

export interface Profile {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  height: string;
  location: string | null;
  screenAgeMin: number;
  screenAgeMax: number;
  skills: string[];
  languages: string[];
  education: string;
  introduction: string | null;
  social: {
    facebook?: string | null;
    instagram?: string | null;
    imdb?: string | null;
    website?: string | null;
  };
  whatsapp_link: string | null;
  profileImage: string | null;
  photos?: string[];
  isProfileComplete: boolean;
  isProfilePublic: boolean;
  date_of_birth: string | null;
  created_at: string;
  updated_at?: string;
}

export type DbProfile = Database['public']['Tables']['profiles']['Row'];

export const dbToProfile = (dbProfile: DbProfile): Profile => {
  let parsedSkills: string[] = [];
  let parsedLanguages: string[] = [];

  try {
    if (dbProfile.skills) {
      parsedSkills = JSON.parse(dbProfile.skills);
    }
    if (dbProfile.languages) {
      parsedLanguages = JSON.parse(dbProfile.languages);
    }
  } catch (error) {
    console.error('Error parsing skills or languages:', error);
  }

  return {
    id: dbProfile.id,
    username: dbProfile.username || dbProfile.id,
    first_name: dbProfile.first_name || '',
    last_name: dbProfile.last_name || '',
    phone_number: dbProfile.phone_number || '',
    height: dbProfile.height || '',
    location: dbProfile.location,
    screenAgeMin: dbProfile.screen_age_min || 18,
    screenAgeMax: dbProfile.screen_age_max || 35,
    skills: parsedSkills,
    languages: parsedLanguages,
    education: dbProfile.education || '',
    introduction: dbProfile.introduction,
    social: dbProfile.social || {
      facebook: null,
      instagram: null,
      imdb: null,
      website: null
    },
    whatsapp_link: dbProfile.whatsapp_link,
    profileImage: dbProfile.profile_image,
    photos: dbProfile.photos,
    isProfileComplete: dbProfile.is_profile_complete || false,
    isProfilePublic: dbProfile.is_profile_public || false,
    date_of_birth: dbProfile.date_of_birth,
    created_at: dbProfile.created_at,
    updated_at: dbProfile.updated_at
  };
};

export type ProfileFormData = Omit<Profile, 'id' | 'created_at'>;

export const REQUIRED_PROFILE_FIELDS: (keyof ProfileFormData)[] = [
  'first_name',
  'last_name',
  'phone_number',
  'height',
  'location',
  'screenAgeMin',
  'screenAgeMax',
  'skills',
  'languages',
  'education',
  'introduction'
]; 