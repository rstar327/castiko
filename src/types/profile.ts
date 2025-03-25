import { Database } from '@/integrations/supabase/types';

type DbProfile = Database['public']['Tables']['profiles']['Row'];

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
  social: SocialLinks | null;
  isProfileComplete: boolean;
  is_profile_public: boolean;
  profileImage: string | null;
  photos: string[];
  username: string;
  created_at: string;
  updated_at: string;
  whatsapp_link: string | null;
  date_of_birth: string | null;
}

export type DbToProfile = (dbProfile: DbProfile) => Profile;

export const dbToProfile: DbToProfile = (dbProfile) => {
  // Extract social data with type safety
  const socialData = typeof dbProfile.social === 'object' && dbProfile.social
    ? dbProfile.social as SocialLinks
    : null;

  // Extract the date of birth from social field if available
  let dateOfBirth = null;
  if (socialData && 'date_of_birth' in socialData) {
    dateOfBirth = socialData.date_of_birth as string;
  }

  return {
    id: dbProfile.id,
    first_name: dbProfile.first_name || '',
    last_name: dbProfile.last_name || '',
    phone_number: dbProfile.phone_number || '',
    height: dbProfile.height || '',
    location: dbProfile.location,
    screenAgeMin: dbProfile.screen_age_min || 0,
    screenAgeMax: dbProfile.screen_age_max || 0,
    skills: dbProfile.skills || [],
    languages: dbProfile.languages || [],
    education: dbProfile.education || '',
    introduction: dbProfile.introduction,
    social: socialData,
    isProfileComplete: dbProfile.is_profile_complete,
    is_profile_public: dbProfile.is_profile_public,
    profileImage: dbProfile.profile_image,
    photos: dbProfile.photos || [],
    username: dbProfile.username || '',
    created_at: dbProfile.created_at,
    updated_at: dbProfile.updated_at,
    whatsapp_link: dbProfile.whatsapp_link || null,
    date_of_birth: dateOfBirth
  };
};

export type ProfileFormData = Omit<Profile, 'id' | 'created_at' | 'updated_at'>;

export const REQUIRED_PROFILE_FIELDS: (keyof ProfileFormData)[] = [
  'first_name',
  'last_name',
  'phone_number',
  'height',
  'screenAgeMin',
  'screenAgeMax',
  'skills',
  'languages',
  'education'
]; 