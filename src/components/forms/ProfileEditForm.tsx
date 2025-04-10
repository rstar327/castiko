/**
 * ProfileEditForm Component
 * 
 * Complete profile edit form with all fields, validation, and submission handling.
 * 
 * NOTE: Auto-save functionality has been intentionally disabled to prevent database errors
 * with the date_of_birth field in the social object. Users must click the Save button
 * to submit their changes.
 */

import { useForm, Controller, UseFormRegister, Control, FieldErrors, UseFormWatch, UseFormGetValues, UseFormGetFieldState, UseFormSetError, UseFormClearErrors, UseFormSetValue, UseFormTrigger, UseFormReturn, UseFormReset, UseFormResetField, UseFormSetFocus, UseFormUnregister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Plus, X, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import React from "react";
import { useAuth } from "@/context/auth";
import { Profile } from "@/types/profile";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileImageUpload } from "@/components/profile/ProfileImageUpload";
import { GalleryUpload } from "@/components/profile/GalleryUpload";
import { Separator } from "@/components/ui/separator";
import { Database } from "@/integrations/supabase/types";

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
  watch?: UseFormWatch<ProfileFormData>;
  getValues?: UseFormGetValues<ProfileFormData>;
  getFieldState?: UseFormGetFieldState<ProfileFormData>;
  setError?: UseFormSetError<ProfileFormData>;
  clearErrors?: UseFormClearErrors<ProfileFormData>;
  setValue?: UseFormSetValue<ProfileFormData>;
  trigger?: UseFormTrigger<ProfileFormData>;
  formState?: UseFormReturn<ProfileFormData>['formState'];
  reset?: UseFormReset<ProfileFormData>;
  resetField?: UseFormResetField<ProfileFormData>;
  setFocus?: UseFormSetFocus<ProfileFormData>;
  unregister?: UseFormUnregister<ProfileFormData>;
}

const FormWrapper: React.FC<ExtendedFormComponentProps> = ({ register, control, errors, children, ...rest }) => {
  return <>{children}</>;
};

const formSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  phone_number: z.string().min(1, "Phone number is required"),
  height: z.string().min(1, "Height is required"),
  location: z.string().min(1, "Location is required"),
  screenAgeMin: z.coerce.number().min(0).default(0),
  screenAgeMax: z.coerce.number().min(0).default(0),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  education: z.string().min(1, "Education and training is required"),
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
    website: z.string().default(""),
    date_of_birth: z.string().default("")
  }).default({
    instagram: "",
    facebook: "",
    imdb: "",
    website: "",
    date_of_birth: ""
  }),
  whatsapp_link: z.string().default(""),
  profile_image: z.string().default(""),
  photos: z.array(z.string()).default([]),
  isProfilePublic: z.boolean().default(true),
  isProfileComplete: z.boolean().default(false),
});

export type ProfileFormData = z.infer<typeof formSchema>;

interface ProfileEditFormProps {
  profile: Profile;
  onSubmit: (data: ProfileFormData) => Promise<void>;
  isSubmitting?: boolean;
}

export function ProfileEditFormComponent({ profile, onSubmit, isSubmitting = false }: ProfileEditFormProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoPlatform, setNewVideoPlatform] = useState<"youtube" | "instagram">("youtube");
  const [additionalVideos, setAdditionalVideos] = useState<Array<{ platform: "youtube" | "instagram", url: string }>>([]);

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone_number: profile.phone_number || '',
      height: profile.height || '',
      location: profile.location || '',
      screenAgeMin: profile.screenAgeMin,
      screenAgeMax: profile.screenAgeMax,
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      languages: Array.isArray(profile.languages) ? profile.languages : [],
      education: profile.education || '',
      introduction: profile.introduction || '',
      social: {
        facebook: profile.social?.facebook || '',
        instagram: profile.social?.instagram || '',
        imdb: profile.social?.imdb || '',
        website: profile.social?.website || '',
        date_of_birth: profile.social?.date_of_birth || profile.date_of_birth || ''
      },
      whatsapp_link: profile.whatsapp_link || '',
      isProfileComplete: profile.isProfileComplete,
      isProfilePublic: profile.isProfilePublic,
      photos: profile.photos || [],
      introduction_video: profile.social?.introduction_video || '',
      additional_videos: [],
      profile_image: profile.profileImage || ''
    }
  });

  const handleFormSubmit = async (data: ProfileFormData) => {
    if (!user) return;
    
    try {
      await onSubmit({
        ...data,
        additional_videos: additionalVideos,
        profile_image: data.profile_image || '',
        photos: Array.isArray(data.photos) ? data.photos : []
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive"
      });
    }
  };

  const watchedSkills = form.watch("skills");
  const watchedLanguages = form.watch("languages");

  const addSkill = () => {
    if (selectedSkill && !watchedSkills.includes(selectedSkill)) {
      const updatedSkills = [...watchedSkills, selectedSkill];
      form.setValue("skills", updatedSkills);
      setSelectedSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    form.setValue("skills", watchedSkills.filter(s => s !== skill));
  };

  const addLanguage = () => {
    if (selectedLanguage && !watchedLanguages.includes(selectedLanguage)) {
      const updatedLanguages = [...watchedLanguages, selectedLanguage];
      form.setValue("languages", updatedLanguages);
      setSelectedLanguage("");
    }
  };

  const removeLanguage = (language: string) => {
    form.setValue("languages", watchedLanguages.filter(l => l !== language));
  };

  const addVideo = () => {
    if (newVideoUrl) {
      const newVideo = {
        platform: newVideoPlatform,
        url: newVideoUrl
      };
      setAdditionalVideos([...additionalVideos, newVideo]);
      setNewVideoUrl("");
    }
  };

  const removeVideo = (index: number) => {
    setAdditionalVideos(additionalVideos.filter((_, i) => i !== index));
  };

  const handleProfileImageUploaded = (url: string) => {
    form.setValue("profile_image", url);
  };

  const handleGalleryImagesUploaded = (urls: string[]) => {
    form.setValue("photos", urls);
  };

  // Location options - pinned metros
  const locationOptions = [
    "Mumbai",
    "Delhi",
    "Bangalore",
    "Chennai",
    "Kolkata",
    "Hyderabad",
    "Pune",
    "Ahmedabad",
    "Other"
  ];

  // Common skills for actors
  const skillOptions = [
    "Acting",
    "Voice Acting",
    "Singing",
    "Dancing",
    "Stunts",
    "Comedy",
    "Improvisation",
    "Martial Arts",
    "Modeling",
    "Horseback Riding",
    "Swimming",
    "Instrument Playing",
    "Other"
  ];

  // Language options
  const languageOptions = [
    "Hindi",
    "English",
    "Tamil",
    "Telugu",
    "Bengali",
    "Marathi",
    "Gujarati",
    "Kannada",
    "Malayalam",
    "Punjabi",
    "Other"
  ];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-8 max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Info Section */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
            <h3 className="text-lg font-medium text-gray-800">Basic Information</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* First Name */}
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="First Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Last Name */}
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Last Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date of Birth */}
              <FormField
                control={form.control}
                name="social.date_of_birth"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date of Birth</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(new Date(field.value), "dd/MM/yyyy")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value ? new Date(field.value) : undefined}
                          onSelect={(date) => 
                            field.onChange(date ? format(date, "yyyy-MM-dd") : "")}
                          initialFocus
                          captionLayout="dropdown-buttons"
                          fromYear={1920}
                          toYear={2023}
                          className="rounded-md"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Height */}
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. 5'10&quot; or 178 cm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Phone Number */}
              <FormField
                control={form.control}
                name="phone_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Phone Number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* WhatsApp Link */}
              <FormField
                control={form.control}
                name="whatsapp_link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp Chat Link</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="WhatsApp number for direct chat" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Add your WhatsApp number for direct chat links
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
          
          {/* Media Section */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
            <h3 className="text-lg font-medium text-gray-800">Profile Media</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Profile Image */}
              <Card>
                <CardContent className="pt-6">
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2">Profile Image</h4>
                    <ProfileImageUpload 
                      onImageUploaded={handleProfileImageUploaded}
                      currentImage={profile.profileImage}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Gallery Images */}
              <Card>
                <CardContent className="pt-6">
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2">Photo Gallery (Up to 5 images)</h4>
                    <GalleryUpload 
                      onImagesUploaded={handleGalleryImagesUploaded}
                      currentImages={profile.photos}
                      maxImages={5}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Career Section */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
            <h3 className="text-lg font-medium text-gray-800">Career Details</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Current Location */}
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Location</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {locationOptions.map((location) => (
                          <SelectItem key={location} value={location}>
                            {location}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Screen Age Range */}
              <div className="flex flex-col space-y-2">
                <FormLabel>Screen Age Range</FormLabel>
                <div className="flex items-center space-x-2">
                  <FormField
                    control={form.control}
                    name="screenAgeMin"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            placeholder="Min Age"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <span>to</span>
                  <FormField
                    control={form.control}
                    name="screenAgeMax"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            placeholder="Max Age"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Education & Training */}
            <FormField
              control={form.control}
              name="education"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Education & Training</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Details about your education and training"
                      className="min-h-32"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Introduction */}
            <FormField
              control={form.control}
              name="introduction"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Introduction</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Write a brief introduction about yourself"
                      className="min-h-32"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Skills */}
            <div className="space-y-2">
              <FormLabel>Skills</FormLabel>
              <div className="flex flex-wrap gap-2 mb-2">
                {watchedSkills.map((skill) => (
                  <Badge key={skill} className="flex items-center gap-1">
                    {skill}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeSkill(skill)}
                    />
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Select onValueChange={setSelectedSkill} value={selectedSkill}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a skill" />
                  </SelectTrigger>
                  <SelectContent>
                    {skillOptions.map((skill) => (
                      <SelectItem key={skill} value={skill}>
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" size="sm" onClick={addSkill}>
                  Add
                </Button>
              </div>
            </div>

            {/* Languages */}
            <div className="space-y-2">
              <FormLabel>Languages</FormLabel>
              <div className="flex flex-wrap gap-2 mb-2">
                {watchedLanguages.map((language) => (
                  <Badge key={language} className="flex items-center gap-1">
                    {language}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeLanguage(language)}
                    />
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Select onValueChange={setSelectedLanguage} value={selectedLanguage}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languageOptions.map((language) => (
                      <SelectItem key={language} value={language}>
                        {language}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" size="sm" onClick={addLanguage}>
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Social Media & Videos */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
            <h3 className="text-lg font-medium text-gray-800">Social Media & Videos</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Social Media Links */}
              <FormField
                control={form.control}
                name="social.instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram Profile</FormLabel>
                    <FormControl>
                      <Input placeholder="Instagram URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="social.facebook"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Facebook Profile</FormLabel>
                    <FormControl>
                      <Input placeholder="Facebook URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="social.imdb"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>IMDB Profile</FormLabel>
                    <FormControl>
                      <Input placeholder="IMDB URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="social.website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Personal Website</FormLabel>
                    <FormControl>
                      <Input placeholder="Website URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Video Links */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="introduction_video"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Introduction Video (YouTube Link)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="YouTube URL" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Add a YouTube video link that introduces yourself
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Additional Video Links */}
              <div className="space-y-2">
                <FormLabel>Additional Video Links</FormLabel>
                <div className="space-y-3">
                  {additionalVideos.map((video, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Badge variant={video.platform === "youtube" ? "default" : "outline"}>
                        {video.platform}
                      </Badge>
                      <span className="flex-1 truncate text-sm">{video.url}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeVideo(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Select 
                    onValueChange={(value: "youtube" | "instagram") => setNewVideoPlatform(value)} 
                    value={newVideoPlatform}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue placeholder="Platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Video URL"
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="button" size="sm" onClick={addVideo}>
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="space-y-4 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
            <h3 className="text-lg font-medium text-gray-800">Privacy Settings</h3>
            <Separator className="bg-gray-200" />
            
            <FormField
              control={form.control}
              name="isProfilePublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Profile Visibility</FormLabel>
                    <FormDescription>
                      Make your profile public so directors and casting agents can find you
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
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center py-6">
          <Button
            type="submit"
            className="w-full md:w-1/3 py-6"
            disabled={isSubmitting}
            size="lg"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Saving...
              </span>
            ) : (
              "Save Profile"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

// Export both as default and named export
export default ProfileEditFormComponent;
export const ProfileEditForm = ProfileEditFormComponent; 