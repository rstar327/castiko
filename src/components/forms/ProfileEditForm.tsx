import { useForm, Controller, UseFormRegister, Control, FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "react-hot-toast";
import { useAuthState } from "@/context/auth/hooks/useAuthState";
import { Database } from "@/integrations/supabase/types";
import { useEffect, useCallback, useState, useRef } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { debounce } from "lodash";
import { createClient } from '@supabase/supabase-js'
import { useNavigate } from "react-router-dom";
import React from "react";
import { useAuth } from "@/context/auth";
import { Profile } from "@/types/profile";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type Tables = Database["public"]["Tables"];
type ProfileInsert = Tables["profiles"]["Insert"];
type ProfileRow = Tables["profiles"]["Row"];

// TypeScript JSON definition to match Supabase Json type
type Json = Database["public"]["Tables"]["profiles"]["Row"]["social"];

// Define a video entry structure
interface VideoEntry {
  platform: 'youtube' | 'instagram';
  url: string;
}

// Extended social links structure to include videos
interface SocialLinks {
  instagram?: string | null;
  facebook?: string | null;
  imdb?: string | null;
  website?: string | null;
  introduction_video?: string | null;
  date_of_birth?: string | null;
  additional_videos?: VideoEntry[] | null;
  [key: string]: string | null | VideoEntry[] | undefined; // Index signature to match Json type
}

// Define a proper Supabase profile type that matches the database schema
interface DatabaseProfileData {
  id: string; // Make id required to match Supabase requirements
  first_name?: string | null;
  last_name?: string | null;
  date_of_birth?: string | null;
  phone_number?: string | null;
  height?: string | null;
  location?: string | null;
  screen_age_min?: number | null;
  screen_age_max?: number | null;
  skills?: string[] | null;
  languages?: string[] | null;
  education?: string | null;
  introduction?: string | null;
  introduction_video?: string | null;
  additional_videos?: VideoEntry[] | null;
  photos?: string[] | null;
  is_profile_complete?: boolean | null;
  is_profile_public?: boolean | null;
  social?: SocialLinks | null;
  whatsapp_link?: string | null;
  profile_image?: string | null;
  updated_at?: string | null;
}

interface FormComponentProps {
  register: UseFormRegister<ProfileFormData>;
  control: Control<ProfileFormData>;
  errors: FieldErrors<ProfileFormData>;
  children: React.ReactNode;
}

interface ExtendedFormComponentProps extends FormComponentProps {
  watch?: any;
  getValues?: any;
  getFieldState?: any;
  setError?: any;
  clearErrors?: any;
  setValue?: any;
  trigger?: any;
  formState?: any;
  reset?: any;
  resetField?: any;
  setFocus?: any;
  unregister?: any;
}

const FormWrapper: React.FC<ExtendedFormComponentProps> = ({ register, control, errors, children, ...rest }) => {
  return <>{children}</>;
};

const formSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  date_of_birth: z.union([
    z.string().min(1, "Date of birth is required"),
    z.date()
  ]).transform(val => typeof val === 'string' ? val : val.toISOString().split('T')[0]),
  phone_number: z.string().min(1, "Phone number is required"),
  height: z.string().min(1, "Height is required"),
  location: z.string().min(1, "Location is required"),
  screen_age_min: z.coerce.number().min(0).default(0),
  screen_age_max: z.coerce.number().min(0).default(0),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  education: z.string().min(1, "Education is required"),
  introduction: z.string().default(""),
  introduction_video: z.string().default(""),
  additional_videos: z.array(z.object({
    platform: z.enum(['youtube', 'instagram']),
    url: z.string()
  })).default([]),
  social: z.object({
    instagram: z.string().default(""),
    facebook: z.string().default(""),
    imdb: z.string().default(""),
    website: z.string().default("")
  }).default({
    instagram: "",
    facebook: "",
    imdb: "",
    website: ""
  }),
  whatsapp_link: z.string().default(""),
  profile_image: z.string().default(""),
  photos: z.array(z.string()).default([]),
  is_profile_public: z.boolean().default(true),
  is_profile_complete: z.boolean().default(false),
});

export type ProfileFormData = z.infer<typeof formSchema>;

interface ProfileEditFormProps {
  profile: Profile;
  onSubmit: (data: ProfileFormData) => Promise<void>;
}

function ProfileEditFormComponent({ profile, onSubmit }: ProfileEditFormProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch
  } = useForm<ProfileFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone_number: profile.phone_number || '',
      height: profile.height || '',
      location: profile.location || '',
      screen_age_min: profile.screenAgeMin,
      screen_age_max: profile.screenAgeMax,
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      languages: Array.isArray(profile.languages) ? profile.languages : [],
      education: profile.education || '',
      introduction: profile.introduction || '',
      social: profile.social || {
        facebook: "",
        instagram: "",
        imdb: "",
        website: ""
      },
      whatsapp_link: profile.whatsapp_link || '',
      is_profile_complete: profile.isProfileComplete,
      is_profile_public: profile.isProfilePublic,
      date_of_birth: profile.date_of_birth || '',
      photos: profile.photos || [],
      introduction_video: "",
      additional_videos: [],
      profile_image: profile.profileImage || ""
    }
  });

  const handleFormSubmit = async (data: ProfileFormData) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      toast.success("Profile updated successfully");
      setTimeout(() => navigate("/profile"), 500);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  const debouncedSave = debounce(async (data: Partial<ProfileFormData>) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          phone_number: data.phone_number || '',
          height: data.height || '',
          location: data.location || '',
          screen_age_min: data.screen_age_min,
          screen_age_max: data.screen_age_max,
          skills: Array.isArray(data.skills) ? data.skills : [],
          languages: Array.isArray(data.languages) ? data.languages : [],
          education: data.education || '',
          introduction: data.introduction || '',
          social: data.social || {},
          whatsapp_link: data.whatsapp_link || '',
          is_profile_complete: data.is_profile_complete,
          is_profile_public: data.is_profile_public,
          date_of_birth: data.date_of_birth || ''
        })
        .eq("id", user.id);

      if (error) throw error;
    } catch (error) {
      console.error("Error auto-saving profile:", error);
    }
  }, 2000);

  const watchedFields = watch();
  useEffect(() => {
    debouncedSave(watchedFields);
  }, [watchedFields]);

  return (
    <div>
      <FormWrapper register={register} control={control} errors={errors}>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Form fields go here */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-4 py-2 text-white bg-primary rounded hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </FormWrapper>
    </div>
  );
}

// Export both as default and named export
export default ProfileEditFormComponent;
export const ProfileEditForm = ProfileEditFormComponent; 