import { Database } from '@/integrations/supabase/types';

export interface SocialLinks {
  instagram?: string | null;
  facebook?: string | null;
  imdb?: string | null;
  website?: string | null;
  introduction_video?: string | null;
  date_of_birth?: string | null;
  education?: string | null;
  introduction?: string | null;
  additional_videos?: Array<{
    platform: 'youtube' | 'instagram';
    url: string;
  }> | null | string;
}

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  height: string;
  location: string;
  screenAgeMin: number;
  screenAgeMax: number;
  skills: string[];
  languages: string[];
  education: string;
  introduction: string;
  introduction_video: string;
  additional_videos: Array<{ platform: 'youtube' | 'instagram'; url: string }>;
  social: {
    facebook: string;
    instagram: string;
    imdb: string;
    website: string;
    date_of_birth: string;
    introduction_video?: string;
  };
  isProfileComplete: boolean;
  isProfilePublic: boolean;
  profileImage: string;
  photos: string[];
  username: string;
  whatsapp_link: string;
  date_of_birth: string;
}

export interface DbProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  height: string | null;
  location: string | null;
  screen_age_min: number | null;
  screen_age_max: number | null;
  skills: string | null;
  languages: string | null;
  education: string | null;
  introduction: string | null;
  social: {
    facebook?: string | null;
    instagram?: string | null;
    imdb?: string | null;
    website?: string | null;
    date_of_birth?: string | null;
    education?: string | null;
    introduction?: string | null;
    introduction_video?: string | null;
  } | null;
  is_profile_public: boolean | null;
  is_profile_complete: boolean | null;
  profile_image: string | null;
  photos: string[] | null;
  username: string | null;
  whatsapp_link: string | null;
  date_of_birth: string | null;
  introduction_video: string | null;
  additional_videos: Array<{ platform: 'youtube' | 'instagram', url: string }> | null;
  updated_at?: string | null;
}

export const dbToProfile = (dbProfile: DbProfile): Profile => {
  // Extract date_of_birth from direct field first, then from social object as fallback
  
  // Handle social data that might be stored as a string
  let socialObject: SocialLinks = {
    facebook: null,
    instagram: null,
    imdb: null,
    website: null,
    date_of_birth: null,
    education: null,
    introduction: null,
    introduction_video: null,
    additional_videos: null
  };

  if (typeof dbProfile.social === 'string') {
    try {
      socialObject = {
        ...socialObject,
        ...JSON.parse(dbProfile.social)
      };
    } catch (e) {
      console.error('Failed to parse social JSON string:', e);
    }
  } else if (dbProfile.social) {
    socialObject = {
      ...socialObject,
      ...dbProfile.social
    };
  }
  
  // Prioritize direct date_of_birth field over the one in social object
  const dateOfBirth = dbProfile.date_of_birth || socialObject?.date_of_birth || '';
  
  // Get education and introduction from both direct field and social object
  const education = dbProfile.education || socialObject?.education || '';
  const introduction = dbProfile.introduction || socialObject?.introduction || '';
  const introductionVideo = dbProfile.introduction_video || socialObject?.introduction_video || '';
  
  // Handle additional videos, defaulting to empty array if not present
  let additionalVideos: Array<{ platform: 'youtube' | 'instagram'; url: string }> = [];
  
  if (dbProfile.additional_videos && Array.isArray(dbProfile.additional_videos)) {
    additionalVideos = dbProfile.additional_videos;
  } else if (socialObject?.additional_videos) {
    try {
      if (typeof socialObject.additional_videos === 'string') {
        additionalVideos = JSON.parse(socialObject.additional_videos);
      } else if (Array.isArray(socialObject.additional_videos)) {
        additionalVideos = socialObject.additional_videos as Array<{ platform: 'youtube' | 'instagram'; url: string }>;
      }
    } catch (e) {
      console.error('Failed to parse additional_videos:', e);
    }
  }
  
  return {
    id: dbProfile.id,
    first_name: dbProfile.first_name || '',
    last_name: dbProfile.last_name || '',
    phone_number: dbProfile.phone_number || '',
    height: dbProfile.height || '',
    location: dbProfile.location || '',
    screenAgeMin: dbProfile.screen_age_min || 0,
    screenAgeMax: dbProfile.screen_age_max || 0,
    skills: dbProfile.skills ? (typeof dbProfile.skills === 'string' ? dbProfile.skills.split(',').map(s => s.trim()) : dbProfile.skills) : [],
    languages: dbProfile.languages ? (typeof dbProfile.languages === 'string' ? dbProfile.languages.split(',').map(l => l.trim()) : dbProfile.languages) : [],
    education: education,
    introduction: introduction,
    introduction_video: introductionVideo,
    additional_videos: additionalVideos,
    social: {
      facebook: socialObject?.facebook || '',
      instagram: socialObject?.instagram || '',
      imdb: socialObject?.imdb || '',
      website: socialObject?.website || '',
      date_of_birth: dateOfBirth,
      introduction_video: introductionVideo
    },
    isProfileComplete: !!dbProfile.is_profile_complete,
    isProfilePublic: dbProfile.is_profile_public || false,
    profileImage: dbProfile.profile_image || '',
    photos: dbProfile.photos || [],
    username: dbProfile.username || '',
    whatsapp_link: dbProfile.whatsapp_link || '',
    date_of_birth: dateOfBirth
  };
};

export type ProfileFormData = {
  id?: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  height: string;
  location: string;
  screenAgeMin: number;
  screenAgeMax: number;
  skills: string[];
  languages: string[];
  education: string;
  introduction: string;
  date_of_birth: string;
  social: {
    facebook: string;
    instagram: string;
    imdb: string;
    website: string;
    date_of_birth: string;
    introduction_video?: string;
  };
  isProfileComplete: boolean;
  isProfilePublic: boolean;
  profileImage: string;
  photos: string[];
  username?: string;
  whatsapp_link: string;
  introduction_video: string;
  additional_videos: Array<{
    platform: 'youtube' | 'instagram';
    url: string;
  }>;
  profile_image: string;
};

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