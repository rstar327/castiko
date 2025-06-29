// /**
//  * ProfileEditForm Component
//  * 
//  * Complete profile edit form with all fields, validation, and submission handling.
//  * 
//  * NOTE: Auto-save functionality has been intentionally disabled to prevent database errors
//  * with the date_of_birth field in the social object. Users must click the Save button
//  * to submit their changes.
//  */

// import { useForm, Controller, UseFormRegister, Control, FieldErrors, UseFormWatch, UseFormGetValues, UseFormGetFieldState, UseFormSetError, UseFormClearErrors, UseFormSetValue, UseFormTrigger, UseFormReturn, UseFormReset, UseFormResetField, UseFormSetFocus, UseFormUnregister } from "react-hook-form";
// import { zodResolver } from "@hookform/resolvers/zod";
// import * as z from "zod";
// import { Button } from "@/components/ui/button";
// import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, Form } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { Textarea } from "@/components/ui/textarea";
// import { Switch } from "@/components/ui/switch";
// import { useState, useEffect } from "react";
// import { DateCalendarComponent } from "@/components/ui/date-calendar";
// import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
// import { format } from "date-fns";
// import { CalendarIcon, Plus, X, Upload } from "lucide-react";
// import { cn } from "@/lib/utils";
// import { useNavigate } from "react-router-dom";
// import React from "react";
// import { useAuth } from "@/context/auth";
// import { Profile } from "@/types/profile";
// import { useToast } from "@/hooks/use-toast";
// import { supabase } from "@/integrations/supabase/client";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent } from "@/components/ui/card";
// import { ProfileImageUpload } from "@/components/profile/ProfileImageUpload";
// import { GalleryUpload } from "@/components/profile/GalleryUpload";
// import { Separator } from "@/components/ui/separator";
// import { Database } from "@/integrations/supabase/types";
// import { generateWhatsAppLink, createWhatsAppGreeting } from "@/utils/whatsAppUtils";
// import { CategorizedSkillsSelect } from '@/components/forms/CategorizedSkillsSelect';

// type Tables = Database["public"]["Tables"];
// type ProfileInsert = Tables["profiles"]["Insert"];
// type ProfileRow = Tables["profiles"]["Row"];

// // TypeScript JSON definition to match Supabase Json type
// type Json = Database["public"]["Tables"]["profiles"]["Row"]["social"];

// // Define a video entry structure
// interface VideoEntry {
//   platform: 'youtube' | 'instagram';
//   url: string;
// }

// // Extended social links structure to include videos
// interface SocialLinks {
//   instagram?: string | null;
//   facebook?: string | null;
//   imdb?: string | null;
//   website?: string | null;
//   introduction_video?: string | null;
//   date_of_birth?: string | null;
//   [key: string]: string | null | VideoEntry[] | undefined; // Index signature to match Json type
// }

// // Define a proper Supabase profile type that matches the database schema
// interface DatabaseProfileData {
//   id: string; // Make id required to match Supabase requirements
//   first_name?: string | null;
//   last_name?: string | null;
//   date_of_birth?: string | null;
//   phone_number?: string | null;
//   height?: string | null;
//   location?: string | null;
//   screen_age_min?: number | null;
//   screen_age_max?: number | null;
//   skills?: string[] | null;
//   languages?: string[] | null;
//   education?: string | null;
//   introduction?: string | null;
//   introduction_video?: string | null;
//   additional_videos?: VideoEntry[] | null;
//   photos?: string[] | null;
//   is_profile_complete?: boolean | null;
//   is_profile_public?: boolean | null;
//   social?: SocialLinks | null;
//   whatsapp_link?: string | null;
//   profile_image?: string | null;
//   updated_at?: string | null;
// }

// interface FormComponentProps {
//   register: UseFormRegister<FormSchema>;
//   control: Control<FormSchema>;
//   errors: FieldErrors<FormSchema>;
//   children: React.ReactNode;
// }

// interface ExtendedFormComponentProps extends FormComponentProps {
//   watch?: UseFormWatch<FormSchema>;
//   getValues?: UseFormGetValues<FormSchema>;
//   getFieldState?: UseFormGetFieldState<FormSchema>;
//   setError?: UseFormSetError<FormSchema>;
//   clearErrors?: UseFormClearErrors<FormSchema>;
//   setValue?: UseFormSetValue<FormSchema>;
//   trigger?: UseFormTrigger<FormSchema>;
//   formState?: UseFormReturn<FormSchema>['formState'];
//   reset?: UseFormReset<FormSchema>;
//   resetField?: UseFormResetField<FormSchema>;
//   setFocus?: UseFormSetFocus<FormSchema>;
//   unregister?: UseFormUnregister<FormSchema>;
// }

// const FormWrapper: React.FC<ExtendedFormComponentProps> = ({ register, control, errors, children, ...rest }) => {
//   return <>{children}</>;
// };

// // Initialize form validation object for date format
// const isValidDateFormat = (value: string): boolean => {
//   if (!value || typeof value !== 'string') return false;
  
//   // Basic regex to check YYYY-MM-DD format
//   const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
//   if (!dateRegex.test(value)) return false;

//   try {
//     // Check if it's a valid date
//     const date = new Date(value);
//     // Additional check to ensure the date is valid and not NaN
//     return !isNaN(date.getTime()) && date.getFullYear() > 1900 && date.getFullYear() < 2100;
//   } catch (error) {
//     console.error('Error validating date format:', error);
//     return false;
//   }
// };

// const profileFormSchema = z.object({
//   id: z.string().optional(),
//   first_name: z.string().min(1, { message: "First name is required" }),
//   last_name: z.string().min(1, { message: "Last name is required" }),
//   phone_number: z.string().default(""),
//   height: z.string().default(""),
//   location: z.string().default(""),
//   screenAgeMin: z.number().default(0),
//   screenAgeMax: z.number().default(0),
//   skills: z.array(z.string()).default([]),
//   languages: z.array(z.string()).default([]),
//   education: z.string().default(""),
//   introduction: z.string().default(""),
//   username: z.string().optional(),
//   date_of_birth: z.string()
//     .min(1, { message: "Date of birth is required" })
//     .refine(
//       isValidDateFormat,
//       { message: "Please enter a valid date in YYYY-MM-DD format" }
//     ),
//   social: z.object({
//     facebook: z.string().default(""),
//     instagram: z.string().default(""),
//     imdb: z.string().default(""),
//     website: z.string().default(""),
//     date_of_birth: z.string().default(""),
//     introduction_video: z.string().optional(),
//   }).default({
//     facebook: "",
//     instagram: "",
//     imdb: "",
//     website: "",
//     date_of_birth: ""
//   }),
//   whatsapp_link: z.string().default(""),
//   profile_image: z.string().default(""),
//   profileImage: z.string().default(""),
//   photos: z.array(z.string()).default([]),
//   isProfilePublic: z.boolean().default(true),
//   isProfileComplete: z.boolean().default(false),
//   introduction_video: z.string().default(""),
//   additional_videos: z.array(z.object({
//     platform: z.enum(['youtube', 'instagram']),
//     url: z.string()
//   })).default([]),
// });

// // Define our form's schema type
// type FormSchema = z.infer<typeof profileFormSchema>;

// // Export ProfileFormData to be used in other components
// export type ProfileFormData = FormSchema;

// interface ProfileEditFormProps {
//   profile: Profile;
//   onSubmit: (data: ProfileFormData) => Promise<void>;
//   isSubmitting?: boolean;
// }

// export function ProfileEditFormComponent({ profile, onSubmit, isSubmitting = false }: ProfileEditFormProps) {
//   const { user } = useAuth();
//   const navigate = useNavigate();
//   const { toast } = useToast();
//   const [selectedSkill, setSelectedSkill] = useState("");
//   const [selectedLanguage, setSelectedLanguage] = useState("");
//   const [newVideoUrl, setNewVideoUrl] = useState("");
//   const [newVideoPlatform, setNewVideoPlatform] = useState<"youtube" | "instagram">("youtube");
//   const [additionalVideos, setAdditionalVideos] = useState<Array<{ platform: "youtube" | "instagram", url: string }>>([]);

//   // Initialize the form FIRST before any useEffect hooks that depend on it
//   const form = useForm<z.infer<typeof profileFormSchema>>({
//     resolver: zodResolver(profileFormSchema),
//     defaultValues: {
//       id: profile.id,
//       first_name: profile.first_name || '',
//       last_name: profile.last_name || '',
//       phone_number: profile.phone_number || '',
//       height: profile.height || '',
//       location: profile.location || '',
//       screenAgeMin: profile.screenAgeMin || 0,
//       screenAgeMax: profile.screenAgeMax || 0,
//       skills: Array.isArray(profile.skills) ? profile.skills : [],
//       languages: Array.isArray(profile.languages) ? profile.languages : [],
//       education: profile.education || '',
//       introduction: profile.introduction || '',
//       date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
//       username: profile.username || '',
//       social: {
//         facebook: profile.social?.facebook || '',
//         instagram: profile.social?.instagram || '',
//         imdb: profile.social?.imdb || '',
//         website: profile.social?.website || '',
//         date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
//         introduction_video: profile.introduction_video || '',
//       },
//       whatsapp_link: profile.whatsapp_link || '',
//       isProfileComplete: profile.isProfileComplete || false,
//       isProfilePublic: profile.isProfilePublic || false,
//       photos: profile.photos || [],
//       profile_image: profile.profileImage || '',
//       profileImage: profile.profileImage || '',
//       introduction_video: profile.introduction_video || '',
//       additional_videos: Array.isArray(profile.additional_videos) ? profile.additional_videos : [],
//     }
//   });

//   // Debug logging for date values
//   useEffect(() => {
//     console.log('ProfileEditForm - Profile date_of_birth:', profile.date_of_birth);
//     console.log('ProfileEditForm - Is valid date format:', profile.date_of_birth ? isValidDateFormat(profile.date_of_birth) : 'No date provided');
//   }, [profile.date_of_birth]);

//   // Reset form when profile data changes (e.g., after successful save)
//   useEffect(() => {
//     console.log('ProfileEditForm - Resetting form with updated profile data');
//     form.reset({
//       id: profile.id,
//       first_name: profile.first_name || '',
//       last_name: profile.last_name || '',
//       phone_number: profile.phone_number || '',
//       height: profile.height || '',
//       location: profile.location || '',
//       screenAgeMin: profile.screenAgeMin || 0,
//       screenAgeMax: profile.screenAgeMax || 0,
//       skills: Array.isArray(profile.skills) ? profile.skills : [],
//       languages: Array.isArray(profile.languages) ? profile.languages : [],
//       education: profile.education || '',
//       introduction: profile.introduction || '',
//       date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
//       username: profile.username || '',
//       social: {
//         facebook: profile.social?.facebook || '',
//         instagram: profile.social?.instagram || '',
//         imdb: profile.social?.imdb || '',
//         website: profile.social?.website || '',
//         date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
//         introduction_video: profile.introduction_video || '',
//       },
//       whatsapp_link: profile.whatsapp_link || '',
//       isProfileComplete: profile.isProfileComplete || false,
//       isProfilePublic: profile.isProfilePublic || false,
//       photos: profile.photos || [],
//       profile_image: profile.profileImage || '',
//       profileImage: profile.profileImage || '',
//       introduction_video: profile.introduction_video || '',
//       additional_videos: Array.isArray(profile.additional_videos) ? profile.additional_videos : [],
//     });
//   }, [profile, form]);

//   // Initialize skills database on component mount
//   useEffect(() => {
//     const initializeSkills = async () => {
//       try {
//         console.log('ProfileEditForm - Initializing skills database...');
//         const { checkAndSeedSkills } = await import('@/services/skills.service');
//         await checkAndSeedSkills();
//         console.log('Skills database initialized successfully');
//       } catch (error) {
//         console.error('Error initializing skills database:', error);
//         // Non-blocking error - we'll fall back to local data if needed
//       }
//     };
    
//     initializeSkills();
//   }, []);

//   // Initialize the additional videos from the profile if available
//   useEffect(() => {
//     try {
//       // Ensure we have a valid array of videos from the profile
//       let initialVideos: VideoEntry[] = [];
      
//       if (profile.additional_videos && Array.isArray(profile.additional_videos)) {
//         // Make a deep copy to avoid reference issues
//         initialVideos = JSON.parse(JSON.stringify(profile.additional_videos));
        
//         // Validate each video has the required fields
//         initialVideos = initialVideos.filter((video: VideoEntry) => 
//           video && 
//           typeof video === 'object' && 
//           video.platform && 
//           video.url &&
//           (video.platform === 'youtube' || video.platform === 'instagram')
//         );
        
//         console.log("Initializing additional videos state with:", initialVideos);
        
//         // Set both the local state and form value for consistency
//         setAdditionalVideos(initialVideos);
//         form.setValue("additional_videos", initialVideos, { shouldValidate: true });
//       }
//     } catch (error) {
//       console.error("Error initializing additional videos:", error);
//       // In case of error, initialize with an empty array
//       setAdditionalVideos([]);
//       form.setValue("additional_videos", [], { shouldValidate: true });
//     }
    
//     // For mobile devices, add a listener for orientation changes to help with form rendering
//     const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
//     if (isMobile) {
//       const handleOrientationChange = () => {
//         // Force a small timeout to let the browser finish the orientation change
//         setTimeout(() => {
//           window.scrollTo(0, 0); // Scroll to top to reset any potential UI issues
//         }, 100);
//       };
      
//       window.addEventListener('orientationchange', handleOrientationChange);
//       return () => {
//         window.removeEventListener('orientationchange', handleOrientationChange);
//       };
//     }
//   }, [profile.additional_videos, form]);

//   const handleFormSubmit = async (data: z.infer<typeof profileFormSchema>) => {
//     console.log('editing..........')
//     if (!user) return;
    
//     try {
//       // Make sure date_of_birth is properly formatted
//       let dateOfBirth = data.date_of_birth || '';
      
//       // Double-check the date format
//       if (!dateOfBirth && form.getValues("date_of_birth")) {
//         dateOfBirth = form.getValues("date_of_birth");
//         console.log("Retrieved date_of_birth from form values:", dateOfBirth);
//       }
      
//       // Add extra validation for date_of_birth
//       if (!dateOfBirth || !isValidDateFormat(dateOfBirth)) {
//         console.error("Date of birth is missing or invalid:", dateOfBirth);
//         toast({
//           title: "Error",
//           description: "Please select a valid date of birth",
//           variant: "destructive"
//         });
//         // Set focus to the date field
//         form.setFocus("date_of_birth");
//         return;
//       }

//       console.log("Form submission - captured date_of_birth:", dateOfBirth);
      
//       // Ensure introduction_video is properly captured
//       const introductionVideo = data.introduction_video || '';
//       console.log("Preparing to submit introduction_video:", introductionVideo);
      
//       // Ensure additional_videos is properly captured and properly formatted
//       // Use the additionalVideos state which contains any videos added during the current session
//       // Validate each video to make sure it has both platform and url
//       let validatedAdditionalVideos: Array<VideoEntry> = [];
      
//       try {
//         // Get videos from both potential sources to ensure we don't miss any
//         const formVideos = Array.isArray(data.additional_videos) ? data.additional_videos : [];
//         const stateVideos = Array.isArray(additionalVideos) ? additionalVideos : [];
        
//         // Combine both sources, preferring state videos which are more likely to be up-to-date
//         const combinedVideos = stateVideos.length > 0 ? stateVideos : formVideos;
        
//         // Filter out invalid entries
//         validatedAdditionalVideos = combinedVideos.filter((video): video is VideoEntry => 
//           video && 
//           typeof video === 'object' && 
//           'platform' in video &&
//           'url' in video &&
//           typeof video.platform === 'string' &&
//           typeof video.url === 'string' &&
//           (video.platform === 'youtube' || video.platform === 'instagram')
//         );
        
//         console.log("Preparing to submit additional_videos:", validatedAdditionalVideos);
//       } catch (error) {
//         console.error("Error processing additional videos for submission:", error);
//         // Fallback to empty array if there's an error
//         validatedAdditionalVideos = [];
//       }
      
//       // Convert the form data to ProfileFormData
//       const formData: ProfileFormData = {
//         id: data.id,
//         first_name: data.first_name,
//         last_name: data.last_name,
//         phone_number: data.phone_number || '',
//         height: data.height || '',
//         location: data.location || '',
//         screenAgeMin: typeof data.screenAgeMin === 'number' ? data.screenAgeMin : 0,
//         screenAgeMax: typeof data.screenAgeMax === 'number' ? data.screenAgeMax : 0,
//         skills: Array.isArray(data.skills) ? data.skills : [],
//         languages: Array.isArray(data.languages) ? data.languages : [],
//         education: data.education || '',
//         introduction: data.introduction || '',
//         social: {
//           facebook: data.social?.facebook || '',
//           instagram: data.social?.instagram || '',
//           imdb: data.social?.imdb || '',
//           website: data.social?.website || '',
//           date_of_birth: dateOfBirth, // Ensure consistency in social object
//           introduction_video: introductionVideo, // Use the captured value
//         },
//         date_of_birth: dateOfBirth, // Explicitly set this field for direct column update
//         isProfileComplete: !!data.isProfileComplete,
//         isProfilePublic: !!data.isProfilePublic,
//         profileImage: data.profileImage || data.profile_image || '',
//         photos: Array.isArray(data.photos) ? data.photos : [],
//         whatsapp_link: data.whatsapp_link || '',
//         introduction_video: introductionVideo, // Use the captured value
//         additional_videos: validatedAdditionalVideos as VideoEntry[], // Use the validated additional videos
//         profile_image: data.profile_image || data.profileImage || '',
//         username: data.username || '',
//       };
      
//       console.log("Submitting with date_of_birth:", dateOfBirth);
//       console.log("Submitting with introduction_video:", introductionVideo);
//       console.log("Submitting with additional_videos:", validatedAdditionalVideos as VideoEntry[]);
      
//       try {
//         await onSubmit(formData);
        
//         // After successful submission, show success message
//         toast({
//           title: "Success",
//           description: "Profile updated successfully!",
//           variant: "default"
//         });
        
//         // Log successful submission for debugging
//         console.log("Profile successfully updated with date_of_birth:", dateOfBirth);
        
//       } catch (submitError) {
//         console.error("Error in form submission:", submitError);
//         throw submitError; // Re-throw to be caught by the outer try/catch
//       }
//     } catch (error) {
//       console.error("Error updating profile:", error);
//       toast({
//         title: "Error",
//         description: `Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
//         variant: "destructive"
//       });
      
//       // On mobile, ensure the error message is visible by scrolling to top
//       if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
//         window.scrollTo(0, 0);
//       }
//     }
//   };

//   const watchedSkills = form.watch("skills") || [];
//   const watchedLanguages = form.watch("languages") || [];

//   const addSkill = () => {
//     if (selectedSkill && !watchedSkills.includes(selectedSkill)) {
//       const updatedSkills = [...watchedSkills, selectedSkill];
//       form.setValue("skills", updatedSkills);
//       setSelectedSkill("");
//     }
//   };

//   const removeSkill = (skill: string) => {
//     form.setValue("skills", watchedSkills.filter(s => s !== skill));
//   };

//   const addLanguage = () => {
//     if (selectedLanguage && !watchedLanguages.includes(selectedLanguage)) {
//       const updatedLanguages = [...watchedLanguages, selectedLanguage];
//       form.setValue("languages", updatedLanguages);
//       setSelectedLanguage("");
//     }
//   };

//   const removeLanguage = (language: string) => {
//     form.setValue("languages", watchedLanguages.filter(l => l !== language));
//   };

//   const addVideo = () => {
//     if (newVideoUrl) {
//       try {
//         // Create the new video object
//         const newVideo = {
//           platform: newVideoPlatform,
//           url: newVideoUrl
//         };
        
//         // Get current videos from both sources to ensure consistency
//         const formVideos = form.getValues("additional_videos") || [];
//         const currentVideos = [...additionalVideos];
        
//         // Create updated videos list, ensuring we start with a valid array
//         const updatedVideos = Array.isArray(currentVideos) ? [...currentVideos, newVideo] : [newVideo];
        
//         // Update both state managers
//         setAdditionalVideos(updatedVideos);
//         form.setValue("additional_videos", updatedVideos, { 
//           shouldValidate: true, 
//           shouldDirty: true 
//         });
        
//         // Clear the input field
//         setNewVideoUrl("");
        
//         // Log for debugging
//         console.log("Added video:", newVideo);
//         console.log("Updated videos array:", updatedVideos);
//         console.log("Form value after update:", form.getValues("additional_videos"));
//       } catch (error) {
//         console.error("Error adding video:", error);
//       }
//     }
//   };

//   const removeVideo = (index: number) => {
//     try {
//       // Get current videos from form to ensure consistency
//       const currentFormVideos = form.getValues("additional_videos") || [];
//       const currentStateVideos = [...additionalVideos];
      
//       // Use whichever array is valid
//       const sourceArray = Array.isArray(currentStateVideos) && currentStateVideos.length > 0 
//         ? currentStateVideos 
//         : Array.isArray(currentFormVideos) && currentFormVideos.length > 0
//           ? currentFormVideos
//           : [];
          
//       // Create a new array without the video at the specified index
//       const updatedVideos = sourceArray.filter((_, i) => i !== index);
      
//       // Update both state managers
//       setAdditionalVideos(updatedVideos);
//       form.setValue("additional_videos", updatedVideos, {
//         shouldValidate: true,
//         shouldDirty: true
//       });
      
//       // Log for debugging
//       console.log("Removed video at index:", index);
//       console.log("Updated videos array:", updatedVideos);
//       console.log("Form value after removal:", form.getValues("additional_videos"));
//     } catch (error) {
//       console.error("Error removing video:", error);
//     }
//   };

//   const handleProfileImageUploaded = (url: string) => {
//     form.setValue("profile_image", url);
//     form.setValue("profileImage", url);
//   };

//   const handleGalleryImagesUploaded = (urls: string[]) => {
//     form.setValue("photos", urls);
//   };

//   // Location options - pinned metros
//   const locationOptions = [
//     "Mumbai",
//     "Delhi",
//     "Bangalore",
//     "Chennai",
//     "Kolkata",
//     "Hyderabad",
//     "Pune",
//     "Ahmedabad",
//     "Other"
//   ];

//   // Common skills for actors
//   const skillOptions = [
//     "Acting",
//     "Voice Acting",
//     "Singing",
//     "Dancing",
//     "Stunts",
//     "Comedy",
//     "Improvisation",
//     "Martial Arts",
//     "Modeling",
//     "Horseback Riding",
//     "Swimming",
//     "Instrument Playing",
//     "Other"
//   ];

//   // Language options
//   const languageOptions = [
//     "Hindi",
//     "English",
//     "Tamil",
//     "Telugu",
//     "Bengali",
//     "Marathi",
//     "Gujarati",
//     "Kannada",
//     "Malayalam",
//     "Punjabi",
//     "Urdu",
//     "Bhojpuri",
//     "Other"
//   ];

//   return (
//     <Form {...form}>
//       <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 max-w-4xl mx-auto px-3 w-full box-border pb-24">
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//           {/* Basic Info Section */}
//           <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
//             <h3 className="text-lg font-medium text-gray-800 text-left">Basic Information</h3>
//             <Separator className="bg-gray-200" />
            
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* First Name */}
//               <FormField
//                 control={form.control}
//                 name="first_name"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">First Name</FormLabel>
//                     <FormControl>
//                       <Input placeholder="First Name" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Last Name */}
//               <FormField
//                 control={form.control}
//                 name="last_name"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Last Name</FormLabel>
//                     <FormControl>
//                       <Input placeholder="Last Name" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Date of Birth */}
//               <FormField
//                 control={form.control}
//                 name="date_of_birth"
//                 render={({ field }) => (
//                   <FormItem className="flex flex-col">
//                     <FormLabel className="flex items-center text-left block">
//                       Date of Birth
//                       <span className="ml-2 text-xs text-gray-500">(Required)</span>
//                     </FormLabel>
//                     <Popover>
//                       <PopoverTrigger asChild>
//                         <FormControl>
//                           <Button
//                             variant="outline"
//                             className={cn(
//                               "w-full pl-3 text-left font-normal justify-start",
//                               !field.value && "text-muted-foreground"
//                             )}
//                           >
//                             {(() => {
//                               try {
//                                 if (field.value && isValidDateFormat(field.value)) {
//                                   return format(new Date(field.value), "dd MMMM yyyy");
//                                 } else {
//                                   return <span>Pick a date</span>;
//                                 }
//                               } catch (error) {
//                                 console.error('Error formatting date for display:', error);
//                                 return <span>Pick a date</span>;
//                               }
//                             })()}
//                             <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
//                           </Button>
//                         </FormControl>
//                       </PopoverTrigger>
//                       <PopoverContent className="w-auto p-0" align="start">
//                         <DateCalendarComponent
//                           key={`date-calendar-${field.value || 'empty'}`}
//                           value={field.value && isValidDateFormat(field.value) ? field.value : null}
//                           onChange={(date) => {
//                             // Format date as YYYY-MM-DD for database
//                             const formattedDate = date || '';
                            
//                             console.log("Date selected in form:", formattedDate);
                            
//                             if (formattedDate && !/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
//                               console.error("Invalid date format received from calendar:", formattedDate);
//                               return;
//                             }
                            
//                             // Update both field value and form state
//                             field.onChange(formattedDate);
                            
//                             // Force update using setValue to ensure the form captures the change
//                             form.setValue("date_of_birth", formattedDate, {
//                               shouldDirty: true,
//                               shouldTouch: true,
//                               shouldValidate: true
//                             });
                            
//                             // Also update the date in social object for consistency
//                             form.setValue("social.date_of_birth", formattedDate, {
//                               shouldDirty: true
//                             });
                            
//                             // Log the date change for debugging
//                             console.log("Date field value after update:", form.getValues("date_of_birth"));
//                             console.log("Social date value after update:", form.getValues("social.date_of_birth"));
                            
//                             // Force the form state to be dirty to ensure it gets saved
//                             form.trigger("date_of_birth");
//                           }}
//                           views={['year', 'month', 'day']}
//                           openTo="day"
//                           className="mui-date-calendar-wrapper"
//                         />
//                       </PopoverContent>
//                     </Popover>
//                     <FormDescription className="text-left block">
//                       Select your date of birth from the calendar.
//                     </FormDescription>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Height */}
//               <FormField
//                 control={form.control}
//                 name="height"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Height</FormLabel>
//                     <FormControl>
//                       <Input placeholder="e.g. 5'10&quot; or 178 cm" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Phone Number */}
//               <FormField
//                 control={form.control}
//                 name="phone_number"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Phone Number</FormLabel>
//                     <FormControl>
//                       <Input placeholder="Phone Number" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* WhatsApp Link */}
//               <FormField
//                 control={form.control}
//                 name="whatsapp_link"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">WhatsApp Chat Link</FormLabel>
//                     <FormControl>
//                       <Input 
//                         placeholder="WhatsApp number for direct chat" 
//                         className="text-left"
//                         {...field} 
//                       />
//                     </FormControl>
//                     <FormDescription className="text-left block">
//                       Add your WhatsApp number for direct chat links
//                     </FormDescription>
//                     <FormMessage />
//                     <Button
//                       type="button"
//                       variant="outline"
//                       size="sm"
//                       className="mt-2 text-[#780177] border-[#780177] hover:bg-[#780177]/10"
//                       onClick={() => {
//                         const phoneNumber = form.getValues('phone_number');
//                         if (phoneNumber) {
//                           const firstName = form.getValues('first_name');
//                           const lastName = form.getValues('last_name');
                          
//                           const whatsappLink = generateWhatsAppLink(
//                             phoneNumber, 
//                             createWhatsAppGreeting(firstName, lastName)
//                           );
                          
//                           form.setValue('whatsapp_link', whatsappLink);
                          
//                           toast({
//                             title: "WhatsApp Link Generated",
//                             description: "Your WhatsApp chat link has been created successfully.",
//                             variant: "default"
//                           });
//                         } else {
//                           toast({
//                             title: "Phone number required",
//                             description: "Please enter your phone number first.",
//                             variant: "destructive"
//                           });
//                         }
//                       }}
//                     >
//                       Generate WhatsApp Link
//                     </Button>
//                   </FormItem>
//                 )}
//               />
//             </div>
//           </div>
          
//           {/* Media Section */}
//           <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
//             <h3 className="text-lg font-medium text-gray-800 text-left">Profile Media</h3>
//             <Separator className="bg-gray-200" />
            
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//               {/* Profile Image */}
//               <Card>
//                 <CardContent className="pt-6">
//                   <div className="mb-4">
//                     <h4 className="text-sm font-medium mb-2 text-left">Profile Image</h4>
//                     <ProfileImageUpload 
//                       onImageUploaded={handleProfileImageUploaded}
//                       currentImage={profile.profileImage}
//                     />
//                   </div>
//                 </CardContent>
//               </Card>
              
//               {/* Gallery Images */}
//               <Card>
//                 <CardContent className="pt-6">
//                   <div className="mb-4">
//                     <h4 className="text-sm font-medium mb-2 text-left">Photo Gallery (Up to 5 images)</h4>
//                     <GalleryUpload 
//                       onImagesUploaded={handleGalleryImagesUploaded}
//                       currentImages={profile.photos}
//                       maxImages={5}
//                     />
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>
//           </div>

//           {/* Career Section */}
//           <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
//             <h3 className="text-lg font-medium text-gray-800 text-left">Career Details</h3>
//             <Separator className="bg-gray-200" />
            
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Current Location */}
//               <FormField
//                 control={form.control}
//                 name="location"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Current Location</FormLabel>
//                     <Select 
//                       onValueChange={field.onChange} 
//                       defaultValue={field.value?.toString() || ""}
//                     >
//                       <FormControl>
//                         <SelectTrigger className="text-left">
//                           <SelectValue placeholder="Select your location" />
//                         </SelectTrigger>
//                       </FormControl>
//                       <SelectContent>
//                         {locationOptions.map((location) => (
//                           <SelectItem key={location} value={location}>
//                             {location}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Screen Age Range */}
//               <div className="flex flex-col space-y-2">
//                 <FormLabel className="text-left block">Screen Age Range</FormLabel>
//                 <div className="flex items-center space-x-2">
//                   <FormField
//                     control={form.control}
//                     name="screenAgeMin"
//                     render={({ field }) => (
//                       <FormItem className="flex-1">
//                         <FormControl>
//                           <Input
//                             type="number"
//                             min={0}
//                             placeholder="Min Age"
//                             className="text-left"
//                             value={field.value || 0}
//                             onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
//                           />
//                         </FormControl>
//                         <FormMessage />
//                       </FormItem>
//                     )}
//                   />
//                   <span>to</span>
//                   <FormField
//                     control={form.control}
//                     name="screenAgeMax"
//                     render={({ field }) => (
//                       <FormItem className="flex-1">
//                         <FormControl>
//                           <Input
//                             type="number"
//                             min={0}
//                             placeholder="Max Age"
//                             className="text-left"
//                             value={field.value || 0}
//                             onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
//                           />
//                         </FormControl>
//                         <FormMessage />
//                       </FormItem>
//                     )}
//                   />
//                 </div>
//               </div>
//             </div>

//             {/* Education & Training */}
//             <FormField
//               control={form.control}
//               name="education"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel className="text-left block">Education & Training</FormLabel>
//                   <FormControl>
//                     <Textarea
//                       placeholder="Details about your education and training"
//                       className="min-h-32 text-left"
//                       {...field}
//                       value={field.value || ""}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             {/* Introduction */}
//             <FormField
//               control={form.control}
//               name="introduction"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel className="text-left block">Introduction</FormLabel>
//                   <FormControl>
//                     <Textarea
//                       placeholder="Write a brief introduction about yourself"
//                       className="min-h-32 text-left"
//                       {...field}
//                       value={field.value || ""}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />

//             {/* Skills */}
//             <div className="space-y-2">
//               <FormLabel className="text-left block">Skills</FormLabel>
//               <FormField
//                 control={form.control}
//                 name="skills"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormControl>
//                       <CategorizedSkillsSelect
//                         selectedSkills={field.value || []}
//                         onChange={(skills) => form.setValue('skills', skills)}
//                         maxSkills={15}
//                       />
//                     </FormControl>
//                     <FormDescription className="text-left block">
//                       Select up to 15 skills from categories or search by name
//                     </FormDescription>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />
//             </div>

//             {/* Languages */}
//             <div className="space-y-2">
//               <FormLabel className="text-left block">Languages</FormLabel>
//               <div className="flex flex-wrap gap-2 mb-2">
//                 {watchedLanguages && watchedLanguages.map((language, index) => (
//                   <div 
//                     key={index} 
//                     className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-[#780177] text-white gap-1"
//                   >
//                     {language}
//                     <X 
//                       className="h-3 w-3 cursor-pointer" 
//                       onClick={() => removeLanguage(language)}
//                     />
//                   </div>
//                 ))}
//               </div>
//               <div className="flex items-center gap-2">
//                 <Select onValueChange={setSelectedLanguage} value={selectedLanguage}>
//                   <SelectTrigger className="w-full text-left">
//                     <SelectValue placeholder="Select a language" />
//                   </SelectTrigger>
//                   <SelectContent>
//                     {languageOptions.map((language) => (
//                       <SelectItem key={language} value={language}>
//                         {language}
//                       </SelectItem>
//                     ))}
//                   </SelectContent>
//                 </Select>
//                 <Button type="button" size="sm" onClick={addLanguage} className="bg-[#780177] hover:bg-[#780177]/90 text-white">
//                   Add
//                 </Button>
//               </div>
//             </div>
//           </div>

//           {/* Social Media & Videos */}
//           <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
//             <h3 className="text-lg font-medium text-gray-800 text-left">Social Media & Videos</h3>
//             <Separator className="bg-gray-200" />
            
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               {/* Social Media Links */}
//               <FormField
//                 control={form.control}
//                 name="social.instagram"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Instagram Handle ONLY - no @, no URL </FormLabel>
//                     <FormControl>
//                       <Input placeholder="Instagram Handle" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <FormField
//                 control={form.control}
//                 name="social.facebook"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Facebook Handle ONLY - no URL </FormLabel>
//                     <FormControl>
//                       <Input placeholder="Facebook Handle" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <FormField
//                 control={form.control}
//                 name="social.imdb"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">IMDB Username</FormLabel>
//                     <FormControl>
//                       <Input placeholder="IMDB Username" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <FormField
//                 control={form.control}
//                 name="social.website"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Personal Website - Full Link</FormLabel>
//                     <FormControl>
//                       <Input placeholder="Website URL" className="text-left" {...field} />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />
//             </div>

//             {/* Video Links */}
//             <div className="space-y-4">
//               <FormField
//                 control={form.control}
//                 name="introduction_video"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel className="text-left block">Introduction Video (YouTube Link)</FormLabel>
//                     <FormControl>
//                       <Input 
//                         placeholder="YouTube URL" 
//                         className="text-left"
//                         {...field}
//                         value={field.value || ""}
//                         onChange={(e) => {
//                           // Update both the direct field and the social object field
//                           const videoUrl = e.target.value;
//                           field.onChange(videoUrl);
                          
//                           // Also update social.introduction_video for consistency
//                           form.setValue("social.introduction_video", videoUrl);
                          
//                           // Log updates for debugging
//                           console.log("Introduction video field updated:", videoUrl);
//                           console.log("Introduction video values:", {
//                             direct: videoUrl,
//                             social: form.getValues("social.introduction_video")
//                           });
//                         }}
//                       />
//                     </FormControl>
//                     <FormDescription className="text-left block">
//                       Add a YouTube video link that introduces yourself (paste the full YouTube URL)
//                     </FormDescription>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Additional Video Links */}
//               <div className="space-y-2">
//                 <FormLabel className="text-left block">Additional Video Links</FormLabel>
//                 <div className="space-y-3">
//                   {additionalVideos.map((video, index) => (
//                     <div key={index} className="flex items-center gap-2">
//                       <div 
//                         className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
//                           video.platform === "youtube" 
//                             ? "border-transparent bg-[#780177] text-white" 
//                             : "text-foreground border-gray-200"
//                         }`}
//                       >
//                         {video.platform}
//                       </div>
//                       <span className="flex-1 truncate text-sm text-left">{video.url}</span>
//                       <Button
//                         type="button"
//                         variant="ghost"
//                         size="sm"
//                         onClick={() => removeVideo(index)}
//                         className="hover:bg-[#780177]/10 hover:text-[#780177]"
//                       >
//                         <X className="h-4 w-4" />
//                       </Button>
//                     </div>
//                   ))}
//                 </div>
//                 <div className="flex items-center gap-2 mt-2">
//                   <Select 
//                     onValueChange={(value: "youtube" | "instagram") => setNewVideoPlatform(value)} 
//                     value={newVideoPlatform}
//                   >
//                     <SelectTrigger className="w-28 text-left">
//                       <SelectValue placeholder="Platform" />
//                     </SelectTrigger>
//                     <SelectContent>
//                       <SelectItem value="youtube">YouTube</SelectItem>
//                       <SelectItem value="instagram">Instagram</SelectItem>
//                     </SelectContent>
//                   </Select>
//                   <Input
//                     placeholder="Video URL"
//                     value={newVideoUrl}
//                     onChange={(e) => setNewVideoUrl(e.target.value)}
//                     className="flex-1 text-left"
//                   />
//                   <Button type="button" size="sm" onClick={addVideo} className="bg-[#780177] hover:bg-[#780177]/90 text-white">
//                     Add
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Privacy Settings - Last section of the form */}
//           <div className="space-y-4 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-6">
//             <h3 className="text-lg font-medium text-gray-800 text-left">Privacy Settings</h3>
//             <Separator className="bg-gray-200" />
            
//             <FormField
//               control={form.control}
//               name="isProfilePublic"
//               render={({ field }) => (
//                 <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
//                   <div className="space-y-0.5 text-left">
//                     <FormLabel className="text-base text-left block">Profile Visibility</FormLabel>
//                     <FormDescription className="text-left block">
//                       Make your profile public so anyone can find and connect with you.
//                     </FormDescription>
//                   </div>
//                   <FormControl>
//                     <Switch
//                       checked={field.value}
//                       onCheckedChange={field.onChange}
//                     />
//                   </FormControl>
//                 </FormItem>
//               )}
//             />
//           </div>
//         </div>

//         {/* No content here - ensuring no extra sections between form content and button */}
        
//         {/* Submit Button - Fixed at bottom */}
//         <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4 md:px-0 ios-fixed">
//           <div className="bg-[#780177] rounded-xl shadow-lg">
//             <Button
//               type="submit"
//               className="w-full py-5 bg-[#780177] hover:bg-[#5a145d] text-white rounded-xl"
//               disabled={isSubmitting}
//               size="lg"
//             >
//               {isSubmitting ? (
//                 <span className="flex items-center justify-center gap-2">
//                   <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
//                   Saving...
//                 </span>
//               ) : (
//                 "Save Profile"
//               )}
//             </Button>
//           </div>
//         </div>
//       </form>
//     </Form>
//   );
// }

// // Export both as default and named export
// export default ProfileEditFormComponent;
// export const ProfileEditForm = ProfileEditFormComponent; 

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
import { useState, useEffect } from "react";
import { DateCalendarComponent } from "@/components/ui/date-calendar";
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
import { generateWhatsAppLink, createWhatsAppGreeting } from "@/utils/whatsAppUtils";
import { CategorizedSkillsSelect } from '@/components/forms/CategorizedSkillsSelect';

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
  register: UseFormRegister<FormSchema>;
  control: Control<FormSchema>;
  errors: FieldErrors<FormSchema>;
  children: React.ReactNode;
}

interface ExtendedFormComponentProps extends FormComponentProps {
  watch?: UseFormWatch<FormSchema>;
  getValues?: UseFormGetValues<FormSchema>;
  getFieldState?: UseFormGetFieldState<FormSchema>;
  setError?: UseFormSetError<FormSchema>;
  clearErrors?: UseFormClearErrors<FormSchema>;
  setValue?: UseFormSetValue<FormSchema>;
  trigger?: UseFormTrigger<FormSchema>;
  formState?: UseFormReturn<FormSchema>['formState'];
  reset?: UseFormReset<FormSchema>;
  resetField?: UseFormResetField<FormSchema>;
  setFocus?: UseFormSetFocus<FormSchema>;
  unregister?: UseFormUnregister<FormSchema>;
}

const FormWrapper: React.FC<ExtendedFormComponentProps> = ({ register, control, errors, children, ...rest }) => {
  return <>{children}</>;
};

// Initialize form validation object for date format
const isValidDateFormat = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;
  
  // Basic regex to check YYYY-MM-DD format
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(value)) return false;

  try {
    // Check if it's a valid date
    const date = new Date(value);
    // Additional check to ensure the date is valid and not NaN
    return !isNaN(date.getTime()) && date.getFullYear() > 1900 && date.getFullYear() < 2100;
  } catch (error) {
    console.error('Error validating date format:', error);
    return false;
  }
};

const profileFormSchema = z.object({
  id: z.string().optional(),
  first_name: z.string().min(1, { message: "First name is required" }),
  last_name: z.string().min(1, { message: "Last name is required" }),
  phone_number: z.string().default(""),
  height: z.string().default(""),
  location: z.string().default(""),
  screenAgeMin: z.number().default(0),
  screenAgeMax: z.number().default(0),
  skills: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  education: z.string().default(""),
  introduction: z.string().default(""),
  username: z.string().optional(),
  date_of_birth: z.string()
    .min(1, { message: "Date of birth is required" })
    .refine(
      isValidDateFormat,
      { message: "Please enter a valid date in YYYY-MM-DD format" }
    ),
  social: z.object({
    facebook: z.string().default(""),
    instagram: z.string().default(""),
    imdb: z.string().default(""),
    website: z.string().default(""),
    date_of_birth: z.string().default(""),
    introduction_video: z.string().optional(),
  }).default({
    facebook: "",
    instagram: "",
    imdb: "",
    website: "",
    date_of_birth: ""
  }),
  whatsapp_link: z.string().default(""),
  profile_image: z.string().default(""),
  profileImage: z.string().default(""),
  photos: z.array(z.string()).default([]),
  isProfilePublic: z.boolean().default(true),
  isProfileComplete: z.boolean().default(false),
  introduction_video: z.string().default(""),
  additional_videos: z.array(z.object({
    platform: z.enum(['youtube', 'instagram']),
    url: z.string()
  })).default([]),
});

// Define our form's schema type
type FormSchema = z.infer<typeof profileFormSchema>;

// Export ProfileFormData to be used in other components
export type ProfileFormData = FormSchema;

interface ProfileEditFormProps {
  profile: Profile;
  onSubmit: (data: ProfileFormData) => Promise<void>;
  isSubmitting?: boolean;
}

// Helper function to format date for calendar display (fixes timezone issue)
const formatDateForDisplay = (dateString: string): string => {
  if (!dateString || !isValidDateFormat(dateString)) return "";
  
  try {
    // Create date using local timezone to avoid day-before display bug
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month is 0-indexed
    return format(date, "dd MMMM yyyy");
  } catch (error) {
    console.error('Error formatting date for display:', error);
    return "";
  }
};

// Helper function to format date for calendar value (ensures correct date selection)
const formatDateForCalendar = (dateString: string): Date | null => {
  if (!dateString || !isValidDateFormat(dateString)) return null;
  
  try {
    // Create date using local timezone
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month is 0-indexed
  } catch (error) {
    console.error('Error formatting date for calendar:', error);
    return null;
  }
};

export function ProfileEditFormComponent({ profile, onSubmit, isSubmitting = false }: ProfileEditFormProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoPlatform, setNewVideoPlatform] = useState<"youtube" | "instagram">("youtube");
  const [additionalVideos, setAdditionalVideos] = useState<Array<{ platform: "youtube" | "instagram", url: string }>>([]);

  // Initialize the form FIRST before any useEffect hooks that depend on it
  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      id: profile.id,
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone_number: profile.phone_number || '',
      height: profile.height || '',
      location: profile.location || '',
      screenAgeMin: profile.screenAgeMin || 0,
      screenAgeMax: profile.screenAgeMax || 0,
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      languages: Array.isArray(profile.languages) ? profile.languages : [],
      education: profile.education || '',
      introduction: profile.introduction || '',
      date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
      username: profile.username || '',
      social: {
        facebook: profile.social?.facebook || '',
        instagram: profile.social?.instagram || '',
        imdb: profile.social?.imdb || '',
        website: profile.social?.website || '',
        date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
        introduction_video: profile.introduction_video || '',
      },
      whatsapp_link: profile.whatsapp_link || '',
      isProfileComplete: profile.isProfileComplete || false,
      isProfilePublic: profile.isProfilePublic || false,
      photos: profile.photos || [],
      profile_image: profile.profileImage || '',
      profileImage: profile.profileImage || '',
      introduction_video: profile.introduction_video || '',
      additional_videos: Array.isArray(profile.additional_videos) ? profile.additional_videos : [],
    }
  });

  // Watch for form changes to determine if there are any modifications
  const formState = form.formState;
  const hasChanges = formState.isDirty || Object.keys(formState.dirtyFields).length > 0;

  // Debug logging for date values
  useEffect(() => {
    console.log('ProfileEditForm - Profile date_of_birth:', profile.date_of_birth);
    console.log('ProfileEditForm - Is valid date format:', profile.date_of_birth ? isValidDateFormat(profile.date_of_birth) : 'No date provided');
  }, [profile.date_of_birth]);

  // Reset form when profile data changes (e.g., after successful save)
  useEffect(() => {
    console.log('ProfileEditForm - Resetting form with updated profile data');
    form.reset({
      id: profile.id,
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone_number: profile.phone_number || '',
      height: profile.height || '',
      location: profile.location || '',
      screenAgeMin: profile.screenAgeMin || 0,
      screenAgeMax: profile.screenAgeMax || 0,
      skills: Array.isArray(profile.skills) ? profile.skills : [],
      languages: Array.isArray(profile.languages) ? profile.languages : [],
      education: profile.education || '',
      introduction: profile.introduction || '',
      date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
      username: profile.username || '',
      social: {
        facebook: profile.social?.facebook || '',
        instagram: profile.social?.instagram || '',
        imdb: profile.social?.imdb || '',
        website: profile.social?.website || '',
        date_of_birth: (profile.date_of_birth && isValidDateFormat(profile.date_of_birth)) ? profile.date_of_birth : '',
        introduction_video: profile.introduction_video || '',
      },
      whatsapp_link: profile.whatsapp_link || '',
      isProfileComplete: profile.isProfileComplete || false,
      isProfilePublic: profile.isProfilePublic || false,
      photos: profile.photos || [],
      profile_image: profile.profileImage || '',
      profileImage: profile.profileImage || '',
      introduction_video: profile.introduction_video || '',
      additional_videos: Array.isArray(profile.additional_videos) ? profile.additional_videos : [],
    });
  }, [profile, form]);

  // Initialize skills database on component mount
  useEffect(() => {
    const initializeSkills = async () => {
      try {
        console.log('ProfileEditForm - Initializing skills database...');
        const { checkAndSeedSkills } = await import('@/services/skills.service');
        await checkAndSeedSkills();
        console.log('Skills database initialized successfully');
      } catch (error) {
        console.error('Error initializing skills database:', error);
        // Non-blocking error - we'll fall back to local data if needed
      }
    };
    
    initializeSkills();
  }, []);

  // Initialize the additional videos from the profile if available
  useEffect(() => {
    try {
      // Ensure we have a valid array of videos from the profile
      let initialVideos: VideoEntry[] = [];
      
      if (profile.additional_videos && Array.isArray(profile.additional_videos)) {
        // Make a deep copy to avoid reference issues
        initialVideos = JSON.parse(JSON.stringify(profile.additional_videos));
        
        // Validate each video has the required fields
        initialVideos = initialVideos.filter((video: VideoEntry) => 
          video && 
          typeof video === 'object' && 
          video.platform && 
          video.url &&
          (video.platform === 'youtube' || video.platform === 'instagram')
        );
        
        console.log("Initializing additional videos state with:", initialVideos);
        
        // Set both the local state and form value for consistency
        setAdditionalVideos(initialVideos);
        form.setValue("additional_videos", initialVideos, { shouldValidate: true });
      }
    } catch (error) {
      console.error("Error initializing additional videos:", error);
      // In case of error, initialize with an empty array
      setAdditionalVideos([]);
      form.setValue("additional_videos", [], { shouldValidate: true });
    }
    
    // For mobile devices, add a listener for orientation changes to help with form rendering
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      const handleOrientationChange = () => {
        // Force a small timeout to let the browser finish the orientation change
        setTimeout(() => {
          window.scrollTo(0, 0); // Scroll to top to reset any potential UI issues
        }, 100);
      };
      
      window.addEventListener('orientationchange', handleOrientationChange);
      return () => {
        window.removeEventListener('orientationchange', handleOrientationChange);
      };
    }
  }, [profile.additional_videos, form]);

  const handleFormSubmit = async (data: z.infer<typeof profileFormSchema>) => {
    console.log('editing..........')
    if (!user) return;
    
    try {
      // Make sure date_of_birth is properly formatted
      let dateOfBirth = data.date_of_birth || '';
      
      // Double-check the date format
      if (!dateOfBirth && form.getValues("date_of_birth")) {
        dateOfBirth = form.getValues("date_of_birth");
        console.log("Retrieved date_of_birth from form values:", dateOfBirth);
      }
      
      // Add extra validation for date_of_birth
      if (!dateOfBirth || !isValidDateFormat(dateOfBirth)) {
        console.error("Date of birth is missing or invalid:", dateOfBirth);
        toast({
          title: "Error",
          description: "Please select a valid date of birth",
          variant: "destructive"
        });
        // Set focus to the date field
        form.setFocus("date_of_birth");
        return;
      }
      
      console.log("Form submission - captured date_of_birth:", dateOfBirth);
      
      // Ensure introduction_video is properly captured
      const introductionVideo = data.introduction_video || '';
      console.log("Preparing to submit introduction_video:", introductionVideo);
      
      // Ensure additional_videos is properly captured and properly formatted
      // Use the additionalVideos state which contains any videos added during the current session
      // Validate each video to make sure it has both platform and url
      let validatedAdditionalVideos: Array<VideoEntry> = [];
      
      try {
        // Get videos from both potential sources to ensure we don't miss any
        const formVideos = Array.isArray(data.additional_videos) ? data.additional_videos : [];
        const stateVideos = Array.isArray(additionalVideos) ? additionalVideos : [];
        
        // Combine both sources, preferring state videos which are more likely to be up-to-date
        const combinedVideos = stateVideos.length > 0 ? stateVideos : formVideos;
        
        // Filter out invalid entries
        validatedAdditionalVideos = combinedVideos.filter((video): video is VideoEntry => 
          video && 
          typeof video === 'object' && 
          'platform' in video &&
          'url' in video &&
          typeof video.platform === 'string' &&
          typeof video.url === 'string' &&
          (video.platform === 'youtube' || video.platform === 'instagram')
        );
        
        console.log("Preparing to submit additional_videos:", validatedAdditionalVideos);
      } catch (error) {
        console.error("Error processing additional videos for submission:", error);
        // Fallback to empty array if there's an error
        validatedAdditionalVideos = [];
      }
      
      // Convert the form data to ProfileFormData
      const formData: ProfileFormData = {
        id: data.id,
        first_name: data.first_name,
        last_name: data.last_name,
        phone_number: data.phone_number || '',
        height: data.height || '',
        location: data.location || '',
        screenAgeMin: typeof data.screenAgeMin === 'number' ? data.screenAgeMin : 0,
        screenAgeMax: typeof data.screenAgeMax === 'number' ? data.screenAgeMax : 0,
        skills: Array.isArray(data.skills) ? data.skills : [],
        languages: Array.isArray(data.languages) ? data.languages : [],
        education: data.education || '',
        introduction: data.introduction || '',
        social: {
          facebook: data.social?.facebook || '',
          instagram: data.social?.instagram || '',
          imdb: data.social?.imdb || '',
          website: data.social?.website || '',
          date_of_birth: dateOfBirth, // Ensure consistency in social object
          introduction_video: introductionVideo, // Use the captured value
        },
        date_of_birth: dateOfBirth, // Explicitly set this field for direct column update
        isProfileComplete: !!data.isProfileComplete,
        isProfilePublic: !!data.isProfilePublic,
        profileImage: data.profileImage || data.profile_image || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
        whatsapp_link: data.whatsapp_link || '',
        introduction_video: introductionVideo, // Use the captured value
        additional_videos: validatedAdditionalVideos as VideoEntry[], // Use the validated additional videos
        profile_image: data.profile_image || data.profileImage || '',
        username: data.username || '',
      };
      
      console.log("Submitting with date_of_birth:", dateOfBirth);
      console.log("Submitting with introduction_video:", introductionVideo);
      console.log("Submitting with additional_videos:", validatedAdditionalVideos as VideoEntry[]);
      
      try {
        await onSubmit(formData);
        
        // After successful submission, show success message
        toast({
          title: "Success",
          description: "Profile updated successfully!",
          variant: "default"
        });
        
        // Log successful submission for debugging
        console.log("Profile successfully updated with date_of_birth:", dateOfBirth);
        
      } catch (submitError) {
        console.error("Error in form submission:", submitError);
        throw submitError; // Re-throw to be caught by the outer try/catch
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: `Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
      
      // On mobile, ensure the error message is visible by scrolling to top
      if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        window.scrollTo(0, 0);
      }
    }
  };

  // Handle cancel button click
  const handleCancel = () => {
    form.reset();
    navigate(-1); // Go back to previous page
  };

  const watchedSkills = form.watch("skills") || [];
  const watchedLanguages = form.watch("languages") || [];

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
      try {
        // Create the new video object
        const newVideo = {
          platform: newVideoPlatform,
          url: newVideoUrl
        };
        
        // Get current videos from both sources to ensure consistency
        const formVideos = form.getValues("additional_videos") || [];
        const currentVideos = [...additionalVideos];
        
        // Create updated videos list, ensuring we start with a valid array
        const updatedVideos = Array.isArray(currentVideos) ? [...currentVideos, newVideo] : [newVideo];
        
        // Update both state managers
        setAdditionalVideos(updatedVideos);
        form.setValue("additional_videos", updatedVideos, { 
          shouldValidate: true, 
          shouldDirty: true 
        });
        
        // Clear the input field
        setNewVideoUrl("");
        
        // Log for debugging
        console.log("Added video:", newVideo);
        console.log("Updated videos array:", updatedVideos);
        console.log("Form value after update:", form.getValues("additional_videos"));
      } catch (error) {
        console.error("Error adding video:", error);
      }
    }
  };

  const removeVideo = (index: number) => {
    try {
      // Get current videos from form to ensure consistency
      const currentFormVideos = form.getValues("additional_videos") || [];
      const currentStateVideos = [...additionalVideos];
      
      // Use whichever array is valid
      const sourceArray = Array.isArray(currentStateVideos) && currentStateVideos.length > 0 
        ? currentStateVideos 
        : Array.isArray(currentFormVideos) && currentFormVideos.length > 0
          ? currentFormVideos
          : [];
          
      // Create a new array without the video at the specified index
      const updatedVideos = sourceArray.filter((_, i) => i !== index);
      
      // Update both state managers
      setAdditionalVideos(updatedVideos);
      form.setValue("additional_videos", updatedVideos, {
        shouldValidate: true,
        shouldDirty: true
      });
      
      // Log for debugging
      console.log("Removed video at index:", index);
      console.log("Updated videos array:", updatedVideos);
      console.log("Form value after removal:", form.getValues("additional_videos"));
    } catch (error) {
      console.error("Error removing video:", error);
    }
  };

  const handleProfileImageUploaded = (url: string) => {
    form.setValue("profile_image", url);
    form.setValue("profileImage", url);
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
    "Urdu",
    "Bhojpuri",
    "Other"
  ];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6 max-w-4xl mx-auto px-3 w-full box-border pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Info Section */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
            <h3 className="text-lg font-medium text-gray-800 text-left">Basic Information</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* First Name */}
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-left block">First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="First Name" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Last Name" className="text-left" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date of Birth - FIXED */}
              <FormField
                control={form.control}
                name="date_of_birth"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="flex items-center text-left block">
                      Date of Birth
                      <span className="ml-2 text-xs text-gray-500">(Required)</span>
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full pl-3 text-left font-normal justify-start",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value && isValidDateFormat(field.value) 
                              ? formatDateForDisplay(field.value)
                              : <span>Pick a date</span>
                            }
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <DateCalendarComponent
                          key={`date-calendar-${field.value || 'empty'}`}
                          value={field.value && isValidDateFormat(field.value) ? field.value : null}
                          onChange={(date) => {
                            if (!date) return;
                            
                            // Format date as YYYY-MM-DD for database (fixes timezone issue)
                            let formattedDate = '';
                            try {
                              if (typeof date === 'string' && isValidDateFormat(date)) {
                                formattedDate = date;
                              } else if (date instanceof Date) {
                                // Use local timezone to prevent day-before bug
                                const year = date.getFullYear();
                                const month = String(date.getMonth() + 1).padStart(2, '0');
                                const day = String(date.getDate()).padStart(2, '0');
                                formattedDate = `${year}-${month}-${day}`;
                              }
                            } catch (error) {
                              console.error('Error formatting selected date:', error);
                              return;
                            }
                            
                            console.log("Date selected in form:", formattedDate);
                            
                            if (!formattedDate || !isValidDateFormat(formattedDate)) {
                              console.error("Invalid date format:", formattedDate);
                              return;
                            }
                            
                            // Update both field value and form state
                            field.onChange(formattedDate);
                            
                            // Force update using setValue to ensure the form captures the change
                            form.setValue("date_of_birth", formattedDate, {
                              shouldDirty: true,
                              shouldTouch: true,
                              shouldValidate: true
                            });
                            
                            // Also update the date in social object for consistency
                            form.setValue("social.date_of_birth", formattedDate, {
                              shouldDirty: true
                            });
                            
                            // Log the date change for debugging
                            console.log("Date field value after update:", form.getValues("date_of_birth"));
                            console.log("Social date value after update:", form.getValues("social.date_of_birth"));
                            
                            // Force the form state to be dirty to ensure it gets saved
                            form.trigger("date_of_birth");
                          }}
                          views={['year', 'month', 'day']}
                          openTo="day"
                          className="mui-date-calendar-wrapper"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription className="text-left block">
                      Select your date of birth from the calendar.
                    </FormDescription>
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
                    <FormLabel className="text-left block">Height</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. 5'10&quot; or 178 cm" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Phone Number" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">WhatsApp Chat Link</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="WhatsApp number for direct chat" 
                        className="text-left"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription className="text-left block">
                      Add your WhatsApp number for direct chat links
                    </FormDescription>
                    <FormMessage />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2 text-[#780177] border-[#780177] hover:bg-[#780177]/10"
                      onClick={() => {
                        const phoneNumber = form.getValues('phone_number');
                        if (phoneNumber) {
                          const firstName = form.getValues('first_name');
                          const lastName = form.getValues('last_name');
                          
                          const whatsappLink = generateWhatsAppLink(
                            phoneNumber, 
                            createWhatsAppGreeting(firstName, lastName)
                          );
                          
                          form.setValue('whatsapp_link', whatsappLink);
                          
                          toast({
                            title: "WhatsApp Link Generated",
                            description: "Your WhatsApp chat link has been created successfully.",
                            variant: "default"
                          });
                        } else {
                          toast({
                            title: "Phone number required",
                            description: "Please enter your phone number first.",
                            variant: "destructive"
                          });
                        }
                      }}
                    >
                      Generate WhatsApp Link
                    </Button>
                  </FormItem>
                )}
              />
            </div>
          </div>
          
          {/* Media Section */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100">
            <h3 className="text-lg font-medium text-gray-800 text-left">Profile Media</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Profile Image */}
              <Card>
                <CardContent className="pt-6">
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2 text-left">Profile Image</h4>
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
                    <h4 className="text-sm font-medium mb-2 text-left">Photo Gallery (Up to 5 images)</h4>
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
            <h3 className="text-lg font-medium text-gray-800 text-left">Career Details</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Current Location */}
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-left block">Current Location</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger className="text-left">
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
                <FormLabel className="text-left block">Screen Age Range</FormLabel>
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
                            className="text-left"
                            value={field.value || 0}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                            className="text-left"
                            value={field.value || 0}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                  <FormLabel className="text-left block">Education & Training</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Details about your education and training"
                      className="min-h-32 text-left"
                      {...field}
                      value={field.value || ""}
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
                  <FormLabel className="text-left block">Introduction</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Write a brief introduction about yourself"
                      className="min-h-32 text-left"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Skills */}
            <div className="space-y-2">
              <FormLabel className="text-left block">Skills</FormLabel>
              <FormField
                control={form.control}
                name="skills"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <CategorizedSkillsSelect
                        selectedSkills={field.value || []}
                        onChange={(skills) => form.setValue('skills', skills)}
                        maxSkills={15}
                      />
                    </FormControl>
                    <FormDescription className="text-left block">
                      Select up to 15 skills from categories or search by name
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Languages */}
            <div className="space-y-2">
              <FormLabel className="text-left block">Languages</FormLabel>
              <div className="flex flex-wrap gap-2 mb-2">
                {watchedLanguages && watchedLanguages.map((language, index) => (
                  <div 
                    key={index} 
                    className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-[#780177] text-white gap-1"
                  >
                    {language}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeLanguage(language)}
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Select onValueChange={setSelectedLanguage} value={selectedLanguage}>
                  <SelectTrigger className="w-full text-left">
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
                <Button type="button" size="sm" onClick={addLanguage} className="bg-[#780177] hover:bg-[#780177]/90 text-white">
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Social Media & Videos */}
          <div className="space-y-6 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
            <h3 className="text-lg font-medium text-gray-800 text-left">Social Media & Videos</h3>
            <Separator className="bg-gray-200" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Social Media Links */}
              <FormField
                control={form.control}
                name="social.instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-left block">Instagram Handle ONLY - no @, no URL </FormLabel>
                    <FormControl>
                      <Input placeholder="Instagram Handle" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">Facebook Handle ONLY - no URL </FormLabel>
                    <FormControl>
                      <Input placeholder="Facebook Handle" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">IMDB Username</FormLabel>
                    <FormControl>
                      <Input placeholder="IMDB Username" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">Personal Website - Full Link</FormLabel>
                    <FormControl>
                      <Input placeholder="Website URL" className="text-left" {...field} />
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
                    <FormLabel className="text-left block">Introduction Video (YouTube Link)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="YouTube URL" 
                        className="text-left"
                        {...field}
                        value={field.value || ""}
                        onChange={(e) => {
                          // Update both the direct field and the social object field
                          const videoUrl = e.target.value;
                          field.onChange(videoUrl);
                          
                          // Also update social.introduction_video for consistency
                          form.setValue("social.introduction_video", videoUrl);
                          
                          // Log updates for debugging
                          console.log("Introduction video field updated:", videoUrl);
                          console.log("Introduction video values:", {
                            direct: videoUrl,
                            social: form.getValues("social.introduction_video")
                          });
                        }}
                      />
                    </FormControl>
                    <FormDescription className="text-left block">
                      Add a YouTube video link that introduces yourself (paste the full YouTube URL)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Additional Video Links */}
              <div className="space-y-2">
                <FormLabel className="text-left block">Additional Video Links</FormLabel>
                <div className="space-y-3">
                  {additionalVideos.map((video, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div 
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          video.platform === "youtube" 
                            ? "border-transparent bg-[#780177] text-white" 
                            : "text-foreground border-gray-200"
                        }`}
                      >
                        {video.platform}
                      </div>
                      <span className="flex-1 truncate text-sm text-left">{video.url}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeVideo(index)}
                        className="hover:bg-[#780177]/10 hover:text-[#780177]"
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
                    <SelectTrigger className="w-28 text-left">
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
                    className="flex-1 text-left"
                  />
                  <Button type="button" size="sm" onClick={addVideo} className="bg-[#780177] hover:bg-[#780177]/90 text-white">
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Settings - Last section of the form */}
          <div className="space-y-4 md:col-span-2 bg-white/50 p-6 rounded-lg shadow-sm border border-gray-100 mt-6">
            <h3 className="text-lg font-medium text-gray-800 text-left">Privacy Settings</h3>
            <Separator className="bg-gray-200" />
            
            <FormField
              control={form.control}
              name="isProfilePublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5 text-left">
                    <FormLabel className="text-base text-left block">Profile Visibility</FormLabel>
                    <FormDescription className="text-left block">
                      Make your profile public so anyone can find and connect with you.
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

        {/* No content here - ensuring no extra sections between form content and button */}
        
        {/* Submit/Cancel Button - Fixed at bottom */}
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4 md:px-0 ios-fixed">
          <div className="bg-white rounded-xl shadow-lg border">
            {hasChanges ? (
              <Button
                type="submit"
                className="w-full py-5 bg-[#780177] hover:bg-[#5a145d] text-white rounded-xl"
                disabled={isSubmitting}
                size="lg"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                    Saving...
                  </span>
                ) : (
                  "Save Profile"
                )}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full py-5 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl"
                onClick={handleCancel}
                size="lg"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </form>
    </Form>
  );
}

// Export both as default and named export
export default ProfileEditFormComponent;
export const ProfileEditForm = ProfileEditFormComponent;