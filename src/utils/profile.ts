export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  height: string;
  location: string;
  screenAgeMin: number;
  screenAgeMax: number;
  skills: Skill[];
  languages: Language[];
  education: Education[];
  introduction: string;
  social?: {
    facebook: string;
    instagram: string;
    imdb: string;
    website: string;
    date_of_birth: string;
  };
  isProfileComplete: boolean;
  isProfilePublic: boolean;
  profileImage: string;
  photos: string[];
  username: string;
  whatsapp_link: string;
  date_of_birth: string;
  introduction_video: string;
  additional_videos: Array<{ platform: 'youtube' | 'instagram'; url: string }>;
};

export type DbProfile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  height: string | null;
  location: string | null;
  screen_age_min: number | null;
  screen_age_max: number | null;
  skills: Skill[] | null;
  languages: Language[] | null;
  education: Education[] | null;
  introduction: string | null;
  social: {
    facebook?: string | null;
    instagram?: string | null;
    imdb?: string | null;
    website?: string | null;
    date_of_birth?: string | null;
    introduction_video?: string | null;
    additional_videos?: Array<{ platform: 'youtube' | 'instagram'; url: string }> | null;
  } | null;
  is_profile_complete: boolean | null;
  is_profile_public: boolean | null;
  profile_image: string | null;
  photos: string[] | null;
  username: string | null;
  whatsapp_link: string | null;
  updated_at?: string | null;
};

export const dbToProfile = (profile: DbProfile): Profile => {
  const social = profile.social || {};
  
  // Handle additional_videos correctly - ensure it's an array of objects
  let additionalVideos: Array<{ platform: 'youtube' | 'instagram'; url: string }> = [];
  if (social.additional_videos) {
    try {
      if (typeof social.additional_videos === 'string') {
        additionalVideos = JSON.parse(social.additional_videos);
      } else if (Array.isArray(social.additional_videos)) {
        additionalVideos = social.additional_videos;
      }
    } catch (e) {
      console.error('Failed to parse additional_videos:', e);
    }
  }
  
  return {
    id: profile.id,
    date_of_birth: social.date_of_birth || '',
    first_name: profile.first_name || '',
    last_name: profile.last_name || '',
    phone_number: profile.phone_number || '',
    height: profile.height || '',
    location: profile.location || '',
    screenAgeMin: profile.screen_age_min || 0,
    screenAgeMax: profile.screen_age_max || 0,
    skills: profile.skills || [],
    languages: profile.languages || [],
    education: profile.education || [],
    introduction: profile.introduction || '',
    social: {
      facebook: social.facebook || '',
      instagram: social.instagram || '',
      imdb: social.imdb || '',
      website: social.website || '',
      date_of_birth: social.date_of_birth || '',
    },
    isProfileComplete: profile.is_profile_complete || false,
    isProfilePublic: profile.is_profile_public || false,
    profileImage: profile.profile_image || '',
    photos: profile.photos || [],
    username: profile.username || '',
    whatsapp_link: profile.whatsapp_link || '',
    introduction_video: social.introduction_video || '',
    additional_videos: additionalVideos,
  };
};

export const profileToDb = (profile: Profile): DbProfile => {
  return {
    id: profile.id,
    first_name: profile.first_name,
    last_name: profile.last_name,
    phone_number: profile.phone_number,
    height: profile.height,
    location: profile.location,
    screen_age_min: profile.screenAgeMin,
    screen_age_max: profile.screenAgeMax,
    skills: profile.skills,
    languages: profile.languages,
    education: profile.education,
    introduction: profile.introduction,
    social: {
      facebook: profile.social?.facebook || "",
      instagram: profile.social?.instagram || "",
      imdb: profile.social?.imdb || "",
      website: profile.social?.website || "",
      date_of_birth: profile.date_of_birth || "",
      introduction_video: profile.introduction_video || "",
      additional_videos: profile.additional_videos || [],
    },
    is_profile_complete: profile.isProfileComplete,
    is_profile_public: profile.isProfilePublic,
    profile_image: profile.profileImage,
    photos: profile.photos,
    username: profile.username,
    whatsapp_link: profile.whatsapp_link,
    updated_at: new Date().toISOString(),
  };
}; 