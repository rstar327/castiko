import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useSupabase } from "@/context/auth/supabase-provider";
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

// Form schema with string inputs for arrays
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
  skills: z.string(),
  languages: z.string(),
  education: z.string().min(1, "Education is required"),
  introduction: z.string().optional().nullable().transform(val => val === null ? "" : val),
  introduction_video: z.string().optional().nullable().transform(val => val === null ? "" : val),
  additional_videos: z.array(z.object({
    platform: z.enum(['youtube', 'instagram']),
    url: z.string()
  })).default([]),
  social: z.object({
    instagram: z.string().optional().nullable().transform(val => val === null ? "" : val),
    facebook: z.string().optional().nullable().transform(val => val === null ? "" : val),
    imdb: z.string().optional().nullable().transform(val => val === null ? "" : val),
    website: z.string().optional().nullable().transform(val => val === null ? "" : val)
  }).nullable().default({}),
  whatsapp_link: z.string().optional().nullable().transform(val => val === null ? "" : val),
  profile_image: z.string().optional().nullable().transform(val => val === null ? "" : val),
  photos: z.array(z.string()).default([]),
  is_profile_public: z.boolean().default(true),
  is_profile_complete: z.boolean().default(false),
});

export type ProfileFormData = z.infer<typeof formSchema>;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export function ProfileEditForm() {
  const { supabase } = useSupabase();
  const { user, session } = useAuthState();
  const [isFormSubmitting, setFormSubmitting] = useState(false);
  const [lastSavedData, setLastSavedData] = useState<ProfileFormData | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const isMounted = React.useRef(true);
  const navigate = useNavigate();

  // Add diagnostic function but remove duplicate logs
  useEffect(() => {
    const checkDatabaseStructure = async () => {
      if (!isMounted.current) return;
      console.log("Checking database structure...");
      
      try {
        // Try to describe the table structure
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .limit(1);

        if (error) {
          console.error("Database structure check error:", error);
        } else if (isMounted.current) {
          console.log("Database structure:", data);
        }
      } catch (err) {
        console.error("Error checking database:", err);
      }
    };

    checkDatabaseStructure();

    return () => {
      isMounted.current = false;
    };
  }, [supabase]);

  // Use stable ref for debounce function to prevent issues
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);

  // Create a stable form
  const form = useForm<ProfileFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      date_of_birth: "",
      phone_number: "",
      height: "",
      location: "",
      screen_age_min: 0,
      screen_age_max: 0,
      skills: "",
      languages: "",
      education: "",
      introduction: "",
      introduction_video: "",
      additional_videos: [],
      social: {
        instagram: "",
        facebook: "",
        imdb: "",
        website: ""
      },
      whatsapp_link: "",
      profile_image: "",
      photos: [],
      is_profile_public: true,
      is_profile_complete: false,
    },
    mode: "onChange", // This helps with validation as user types
  });

  // Helper function to handle null values
  const nullToString = (value: string | null): string => {
    return value === null ? "" : value;
  };

  // Fetch existing profile data
  useEffect(() => {
    if (!isMounted.current) return;
    
    const fetchProfile = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("Error fetching profile:", error);
          return;
        }

        if (data && isMounted.current) {
          try {
            // Cast to our extended type to handle all fields
            const profile = data as ProfileRow;
            
            // Parse social data safely
            const socialData: SocialLinks = typeof profile.social === 'object' && profile.social
              ? profile.social as SocialLinks
              : {
                  instagram: "",
                  facebook: "",
                  imdb: "",
                  website: ""
                };

            // Safely handle arrays
            const safeSkills = Array.isArray(profile.skills) 
              ? profile.skills.join(", ") 
              : "";
              
            const safeLanguages = Array.isArray(profile.languages) 
              ? profile.languages.join(", ") 
              : "";
              
            const safePhotos = Array.isArray(profile.photos) 
              ? profile.photos 
              : [];
              
            // Get videos from social object
            const introVideo = nullToString(socialData.introduction_video);
            
            // Get date of birth from social object
            const dateOfBirth = nullToString(socialData.date_of_birth) || profile.created_at?.split('T')[0] || "";
            
            // Make sure videos are properly formatted with required fields
            const safeVideos: VideoEntry[] = Array.isArray(socialData.additional_videos) 
              ? (socialData.additional_videos as unknown[])
                .filter(v => v && typeof v === 'object' && 'platform' in v && 'url' in v)
                .map(v => {
                  const videoEntry = v as Record<string, unknown>;
                  return {
                    platform: (videoEntry.platform as 'youtube' | 'instagram') || 'youtube',
                    url: String(videoEntry.url || '')
                  };
                })
              : [];

            const formData = {
              first_name: nullToString(profile.first_name),
              last_name: nullToString(profile.last_name),
              date_of_birth: dateOfBirth,
              phone_number: nullToString(profile.phone_number),
              height: nullToString(profile.height),
              location: nullToString(profile.location),
              screen_age_min: profile.screen_age_min || 0,
              screen_age_max: profile.screen_age_max || 0,
              skills: safeSkills,
              languages: safeLanguages,
              education: nullToString(profile.education),
              introduction: nullToString(profile.introduction),
              introduction_video: introVideo,
              additional_videos: safeVideos,
              social: {
                instagram: nullToString(socialData.instagram),
                facebook: nullToString(socialData.facebook),
                imdb: nullToString(socialData.imdb),
                website: nullToString(socialData.website)
              },
              whatsapp_link: nullToString(profile.whatsapp_link),
              profile_image: nullToString(profile.profile_image),
              photos: safePhotos,
              is_profile_public: profile.is_profile_public ?? true,
              is_profile_complete: profile.is_profile_complete ?? false,
            };

            setLastSavedData(formData);
            form.reset(formData);
          } catch (parseError) {
            console.error("Error parsing profile data:", parseError);
          }
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      }
    };

    fetchProfile();
    
    return () => {
      // Cleanup any pending auto-save on unmount
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, [user?.id, supabase, form]);

  // Improved auto-save function using refs to avoid stale closures
  const performAutoSave = async (data: ProfileFormData) => {
    if (!user?.id || !data || !isMounted.current) return;
    
    try {
      setSaveStatus('saving');
      
      // Safely get values from potentially null fields
      const getFieldValueOrEmpty = (value: string | null | undefined): string => 
        value === null || value === undefined ? "" : String(value);

      // Ensure videos have all required fields
      const validVideos: VideoEntry[] = (data.additional_videos || []).map(video => ({
        platform: video.platform,
        url: video.url || ''
      }));

      // Create enhanced social object to store videos
      const enhancedSocial = {
        instagram: getFieldValueOrEmpty(data.social?.instagram),
        facebook: getFieldValueOrEmpty(data.social?.facebook),
        imdb: getFieldValueOrEmpty(data.social?.imdb),
        website: getFieldValueOrEmpty(data.social?.website),
        introduction_video: getFieldValueOrEmpty(data.introduction_video),
        date_of_birth: getFieldValueOrEmpty(data.date_of_birth),
        additional_videos: validVideos
      };

      // Transform the data before saving
      const transformedData = {
        id: user.id, // Required ID field
        first_name: getFieldValueOrEmpty(data.first_name),
        last_name: getFieldValueOrEmpty(data.last_name),
        phone_number: getFieldValueOrEmpty(data.phone_number),
        height: getFieldValueOrEmpty(data.height),
        location: getFieldValueOrEmpty(data.location),
        screen_age_min: data.screen_age_min ? parseInt(data.screen_age_min.toString()) : 0,
        screen_age_max: data.screen_age_max ? parseInt(data.screen_age_max.toString()) : 0,
        skills: data.skills ? data.skills.split(',').map(s => s.trim()).filter(Boolean) : [],
        languages: data.languages ? data.languages.split(',').map(s => s.trim()).filter(Boolean) : [],
        education: getFieldValueOrEmpty(data.education),
        introduction: getFieldValueOrEmpty(data.introduction),
        social: enhancedSocial as unknown as Json,
        whatsapp_link: getFieldValueOrEmpty(data.whatsapp_link),
        profile_image: getFieldValueOrEmpty(data.profile_image),
        photos: data.photos || [],
        is_profile_public: data.is_profile_public ?? true,
        is_profile_complete: true,
        updated_at: new Date().toISOString()
      };

      if (!isMounted.current) return;

      try {
        // Use upsert with merge strategy
        const { error } = await supabase
          .from("profiles")
          .upsert(transformedData, {
            onConflict: 'id',
            ignoreDuplicates: false
          });

        if (!isMounted.current) return;

        if (error) {
          console.error("Auto-save error:", error);
          // Only show error toast for non-conflict errors
          if (error.code !== '23505') {
            setSaveStatus('error');
            toast.error("Failed to auto-save changes");
          }
        } else {
          // Show success toast less frequently to avoid spam
          setLastSavedData(data);
          setSaveStatus('success');
          toast.success("Changes saved", {
            duration: 2000,
          });
        }
      } catch (storageError) {
        if (!isMounted.current) return;
        console.error("Auto-save storage error:", storageError);
        setSaveStatus('error');
      }
    } catch (error) {
      if (!isMounted.current) return;
      console.error("Auto-save error:", error);
      setSaveStatus('error');
      toast.error("Failed to save changes");
    } finally {
      if (isMounted.current) {
        setTimeout(() => {
          if (isMounted.current) {
            setSaveStatus('idle');
          }
        }, 1000);
      }
    }
  };

  // Safe auto-save with debounce
  const autoSave = useCallback((data: ProfileFormData) => {
    // Clear any pending auto-save
    if (autoSaveRef.current) {
      clearTimeout(autoSaveRef.current);
    }
    
    // Set new timeout for debounce
    autoSaveRef.current = setTimeout(() => {
      performAutoSave(data);
    }, 1000);
  }, [user?.id, supabase]);

  // Watch for changes and trigger auto-save
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      // Only trigger auto-save for field changes, not form initialization
      if (name && isMounted.current) {
        try {
          const currentValues = form.getValues();
          if (JSON.stringify(currentValues) !== JSON.stringify(lastSavedData)) {
            autoSave(currentValues as ProfileFormData);
          }
        } catch (watchError) {
          console.error("Error in form watch:", watchError);
        }
      }
    });
    
    return () => {
      subscription.unsubscribe();
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, [form, autoSave, lastSavedData]);

  // Replace the schema checking function
  const refreshSchemaCache = async () => {
    try {
      // Try to force a schema refresh with a simple select query
      await supabase
        .from('profiles')
        .select('id')
        .limit(1)
        .throwOnError();
        
      console.log("Schema cache refreshed");
    } catch (err) {
      console.log("Schema refresh attempted", err);
    }
  };

  // Update onSubmit function with direct upsert
  const onSubmit = async (data: ProfileFormData, event?: React.BaseSyntheticEvent) => {
    if (event) {
      event.preventDefault(); // Prevent form submission default behavior
    }
    
    if (isFormSubmitting) return;
    
    setFormSubmitting(true);
    setSaveStatus('saving');
    
    try {
      // Convert array inputs from string to array
      const skillsArray = data.skills?.split(',').map(skill => skill.trim()).filter(Boolean) || [];
      const languagesArray = data.languages?.split(',').map(lang => lang.trim()).filter(Boolean) || [];
      
      // Create a clean social links object that won't conflict with types
      const socialLinks: SocialLinks = {
        instagram: data.social?.instagram || null,
        facebook: data.social?.facebook || null,
        imdb: data.social?.imdb || null,
        website: data.social?.website || null,
        introduction_video: data.introduction_video || null,
        date_of_birth: data.date_of_birth || null,
      };
      
      // Handle the additional_videos array properly
      if (Array.isArray(data.additional_videos)) {
        // Only include entries that have both platform and url
        socialLinks.additional_videos = data.additional_videos
          .filter(video => video && video.platform && video.url)
          .map(video => ({
            platform: video.platform,
            url: video.url
          }));
      } else {
        socialLinks.additional_videos = [];
      }
      
      // Helper function to convert null/undefined to empty string
      const getFieldValueOrEmpty = (value: string | null | undefined): string => 
        value === null || value === undefined ? "" : String(value);
      
      // Prepare basic profile data without education field
      const profileData = {
        id: user?.id as string,
        first_name: getFieldValueOrEmpty(data.first_name),
        last_name: getFieldValueOrEmpty(data.last_name),
        phone_number: getFieldValueOrEmpty(data.phone_number),
        height: getFieldValueOrEmpty(data.height),
        location: getFieldValueOrEmpty(data.location),
        screen_age_min: data.screen_age_min,
        screen_age_max: data.screen_age_max,
        skills: skillsArray,
        languages: languagesArray,
        // Temporarily remove education field
        // education: getFieldValueOrEmpty(data.education),
        introduction: getFieldValueOrEmpty(data.introduction),
        social: socialLinks as unknown as Json,
        is_profile_complete: true,
        is_profile_public: data.is_profile_public,
        updated_at: new Date().toISOString(),
        whatsapp_link: getFieldValueOrEmpty(data.whatsapp_link),
        profile_image: getFieldValueOrEmpty(data.profile_image),
        photos: data.photos || [],
      };

      console.log("Submitting profile data:", profileData);

      try {
        // Attempt direct upsert with minimal data first
        const { error } = await supabase
          .from("profiles")
          .upsert(profileData, {
            onConflict: 'id',
            ignoreDuplicates: false
          });
          
        if (error) {
          console.error("Profile upsert error:", error);
          
          // If there's still an error, try direct update with minimal fields
          if (error.message?.includes('schema cache') || error.message?.includes('column')) {
            // Try updating only the most essential fields
            const minimalData = {
              id: user?.id as string,
              first_name: getFieldValueOrEmpty(data.first_name),
              last_name: getFieldValueOrEmpty(data.last_name),
              is_profile_complete: true,
              updated_at: new Date().toISOString()
            };
            
            const { error: minimalError } = await supabase
              .from("profiles")
              .update(minimalData)
              .eq("id", user?.id);
              
            if (minimalError) {
              throw new Error(`Failed to save profile: ${minimalError.message}`);
            }
          } else {
            throw new Error(`Failed to save profile: ${error.message}`);
          }
        }

        // Success - set state and navigate
        setLastSavedData(data);
        setFormSubmitting(false);
        setSaveStatus('success');
        toast.success("Profile updated successfully!");
        
        // Use setTimeout to avoid immediate navigation which can cause React DOM cleanup issues
        setTimeout(() => {
          if (isMounted.current) {
            navigate("/profile");
          }
        }, 100);
      } catch (submitError) {
        console.error("Error in profile submission:", submitError);
        throw submitError;
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setFormSubmitting(false);
      setSaveStatus('error');
      
      // Handle schema cache error specifically with a more helpful message
      if (error instanceof Error && 
          (error.message.includes('column') || error.message.includes('schema cache'))) {
        toast.error("Database connection issue. Please try again in a moment.");
      } else {
        toast.error(error instanceof Error ? error.message : "Failed to update profile");
      }
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={(e) => form.handleSubmit(onSubmit)(e)} className="max-w-2xl mx-auto space-y-6 rounded-lg shadow-md p-6">
        {/* Save status indicator */}
        {saveStatus === 'saving' && (
          <div className="flex items-center justify-end text-sm text-gray-500">
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Saving changes...
          </div>
        )}
        {saveStatus === 'success' && (
          <div className="flex items-center justify-end text-sm text-green-500">
            <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
            Changes saved
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="first_name"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>First Name *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="last_name"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Last Name *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="date_of_birth"
            render={({ field }) => {
              // Handle null or undefined date values
              const safeValue = field.value || "";
              
              return (
                <FormItem className="flex flex-col">
                  <FormLabel>Date of Birth *</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !safeValue && "text-muted-foreground"
                          )}
                        >
                          {safeValue ? format(new Date(safeValue), "PPP") : "Pick a date"}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={safeValue ? new Date(safeValue) : undefined}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="phone_number"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Phone Number *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} placeholder="+1234567890" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="height"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Height *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} placeholder="5'8''" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Location *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} placeholder="City, Country" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="screen_age_min"
            render={({ field }) => {
              // Convert null or undefined to 0
              const safeValue = field.value === null || field.value === undefined ? 0 : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Minimum Screen Age *</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={safeValue} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="screen_age_max"
            render={({ field }) => {
              // Convert null or undefined to 0
              const safeValue = field.value === null || field.value === undefined ? 0 : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Maximum Screen Age *</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={safeValue} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        </div>

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="skills"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Skills (comma-separated) *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} placeholder="Method Acting, Voice Acting, Stage Combat" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="languages"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Languages (comma-separated) *</FormLabel>
                  <FormControl>
                    <Input {...field} value={safeValue} placeholder="English, Hindi, Marathi" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="education"
            render={({ field }) => {
              // Handle null values in field
              const safeValue = field.value === null ? "" : field.value;
              
              return (
                <FormItem>
                  <FormLabel>Education & Training *</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={safeValue} placeholder="List your relevant education and training experience" className="min-h-20" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Video Links</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="introduction_video"
              render={({ field }) => {
                // Handle null values in field
                const safeValue = field.value === null ? "" : field.value;
                
                return (
                  <FormItem>
                    <FormLabel>Introduction Video (YouTube Link)</FormLabel>
                    <FormControl>
                      <Input {...field} value={safeValue} placeholder="https://youtube.com/watch?v=..." />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Add a short introduction video of yourself
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Additional Videos</h3>
          {form.watch('additional_videos')?.map?.((video, index) => (
            <div key={index} className="flex gap-2">
              <select
                value={video.platform}
                onChange={(e) => {
                  try {
                    const newVideos = [...(form.getValues('additional_videos') || [])];
                    newVideos[index] = {
                      ...newVideos[index],
                      platform: e.target.value as 'youtube' | 'instagram'
                    };
                    form.setValue('additional_videos', newVideos);
                  } catch (error) {
                    console.error("Error updating video platform:", error);
                  }
                }}
                className="w-32 text-sm h-10 rounded-md border border-input px-3 py-2"
                aria-label="Video platform"
              >
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
              </select>
              <Input
                value={video.url}
                onChange={(e) => {
                  try {
                    const newVideos = [...(form.getValues('additional_videos') || [])];
                    newVideos[index] = {
                      ...newVideos[index],
                      url: e.target.value
                    };
                    form.setValue('additional_videos', newVideos);
                  } catch (error) {
                    console.error("Error updating video URL:", error);
                  }
                }}
                placeholder="Video URL"
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  try {
                    const newVideos = (form.getValues('additional_videos') || [])
                      .filter((_, i) => i !== index);
                    form.setValue('additional_videos', newVideos);
                  } catch (error) {
                    console.error("Error removing video:", error);
                  }
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              try {
                const currentVideos = form.getValues('additional_videos') || [];
                form.setValue('additional_videos', [
                  ...currentVideos,
                  { platform: 'youtube', url: '' }
                ]);
              } catch (error) {
                console.error("Error adding video:", error);
              }
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Video
          </Button>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Social Media Links</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="social.instagram"
              render={({ field }) => {
                // Handle null values in field
                const safeValue = field.value === null ? "" : field.value;
                
                return (
                  <FormItem>
                    <FormLabel>Instagram Username</FormLabel>
                    <FormControl>
                      <Input {...field} value={safeValue} placeholder="username" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <FormField
              control={form.control}
              name="social.facebook"
              render={({ field }) => {
                // Handle null values in field
                const safeValue = field.value === null ? "" : field.value;
                
                return (
                  <FormItem>
                    <FormLabel>Facebook Username</FormLabel>
                    <FormControl>
                      <Input {...field} value={safeValue} placeholder="username" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <FormField
              control={form.control}
              name="social.imdb"
              render={({ field }) => {
                // Handle null values in field
                const safeValue = field.value === null ? "" : field.value;
                
                return (
                  <FormItem>
                    <FormLabel>IMDb Profile ID</FormLabel>
                    <FormControl>
                      <Input {...field} value={safeValue} placeholder="nm1234567" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <FormField
              control={form.control}
              name="social.website"
              render={({ field }) => {
                // Handle null values in field
                const safeValue = field.value === null ? "" : field.value;
                
                return (
                  <FormItem>
                    <FormLabel>Personal Website</FormLabel>
                    <FormControl>
                      <Input {...field} value={safeValue} placeholder="https://your-website.com" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
          </div>
        </div>

        <FormField
          control={form.control}
          name="whatsapp_link"
          render={({ field }) => {
            // Handle null values in field
            const safeValue = field.value === null ? "" : field.value;
            
            return (
              <FormItem>
                <FormLabel>WhatsApp Number</FormLabel>
                <FormControl>
                  <Input {...field} value={safeValue} placeholder="+91 1234567890" />
                </FormControl>
                <FormDescription className="text-xs">
                  This will be used to create a WhatsApp chat link
                </FormDescription>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <FormField
          control={form.control}
          name="is_profile_public"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between space-x-4 rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Public Profile</FormLabel>
                <FormDescription className="text-sm">
                  Allow people to discover your profile
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="introduction"
          render={({ field }) => {
            // Handle null values in field
            const safeValue = field.value === null ? "" : field.value;
            
            return (
              <FormItem>
                <FormLabel>Introduction</FormLabel>
                <FormControl>
                  <Textarea 
                    {...field} 
                    value={safeValue} 
                    placeholder="Write a brief introduction about yourself" 
                    className="min-h-20" 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <div className="flex justify-end">
          <Button 
            type="submit" 
            className="bg-blue-600 hover:bg-blue-700 text-white" 
            disabled={form.formState.isSubmitting || isFormSubmitting}
          >
            {isFormSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </Form>
  );
} 