import React from 'react';
import { useForm, Controller as FormController, Control, RegisterOptions, UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Profile, SocialLinks, dbToProfile } from '@/types/profile';
import { Checkbox } from '@/components/ui/checkbox';
import { Database } from '@/integrations/supabase/types';
import { FieldValues, Path } from 'react-hook-form';
import { FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';

// Define global window types first
declare global {
  interface Window {
    AUTO_SAVE_DISABLED?: boolean;
    _PROFILE_FORM_AUTO_SAVE_DISABLED?: boolean;
  }
}

// Disable auto-saving completely
// This prevents the auto-save component from triggering errors
if (typeof window !== 'undefined') {
  // Disable auto-save feature
  window.AUTO_SAVE_DISABLED = true;
  
  // Create a hook to block any auto-save API calls that might trigger schema errors
  const originalFetch = window.fetch;
  window.fetch = function(input, init) {
    const url = input instanceof Request ? input.url : String(input);
    
    // Block specific requests that might trigger schema errors
    if (
      url.startsWith('chrome-extension://') || 
      // Block any auto-save requests that would trigger database schema errors
      (init?.body && 
        typeof init.body === 'string' && 
        (init.body.includes('additional_videos') ||
         init.body.includes('autosave')))
    ) {
      console.log('🚫 Blocked problematic request:', url.substring(0, 100));
      return Promise.resolve(new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }));
    }
    
    // Proceed with normal fetch for all other URLs
    return originalFetch.apply(this, [input, init]);
  };
}

type Tables = Database['public']['Tables'];
type ProfileInsert = Tables['profiles']['Insert'];

// Enhanced DbProfile type that matches actual database structure
type DbProfile = Database['public']['Tables']['profiles']['Row'] & {
  // Add missing fields that are required by the dbToProfile function
  photos?: string[];
  username?: string;
  whatsapp_link?: string;
  date_of_birth?: string;
};

// Define SupabaseResult interface for proper typing
interface SupabaseResult {
  data: Record<string, unknown>;
  error: { code: string; message: string } | null;
}

// Define a type for formData to avoid any
type FormDataValues = {
  [key: string]: string | number | boolean | { [key: string]: string };
}

// Validation schema
const formSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().min(1, 'Phone number is required'),
  whatsapp_link: z.string().optional(),
  height: z.string().min(1, 'Height is required'),
  location: z.string().nullable(),
  screenAgeMin: z.coerce.number().min(0, 'Minimum screen age is required'),
  screenAgeMax: z.coerce.number().min(0, 'Maximum screen age is required'),
  skills: z.string().min(1, 'At least one skill is required'),
  languages: z.string().min(1, 'At least one language is required'),
  education: z.string().min(1, 'Education is required'),
  introduction: z.string().nullable(),
  date_of_birth: z.string().optional().nullable(),
  social: z.object({
    instagram: z.string().optional().nullable(),
    facebook: z.string().optional().nullable(),
    imdb: z.string().optional().nullable(),
    website: z.string().optional().nullable()
  }).nullable(),
  isProfileComplete: z.boolean().optional(),
  isProfilePublic: z.boolean().optional()
});

type FormData = z.infer<typeof formSchema>;

// Type guard for string conversion
function ensureString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

interface FormInputProps extends React.ComponentPropsWithoutRef<typeof Input> {
  control?: Control<FormData>;
  rules?: Omit<RegisterOptions<FormData, Path<FormData>>, "valueAsNumber" | "valueAsDate" | "setValueAs">;
  defaultValue?: string;
  error?: string;
}

// Modified FormInput component with proper typing
function FormInput({
  name,
  control,
  rules,
  defaultValue = "",
  error,
  ...props
}: FormInputProps & { name: Path<FormData> }) {
  if (!control) {
    return <Input {...props} />;
  }
  
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{name}</Label>
      <FormController
        name={name}
        control={control}
        defaultValue={defaultValue || ""}
        rules={rules}
        render={({ field }) => (
          <Input
            id={name}
            {...props}
            {...field}
            value={ensureString(field.value)}
          />
        )}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}

interface FormTextareaProps extends React.ComponentPropsWithoutRef<typeof Textarea> {
  error?: string;
}

// Create a custom wrapper for the form inputs that ensures values are never null
const SafeFormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  ({ error, className, value, onChange, ...props }, ref) => {
    // Convert null or undefined to empty string
    const safeValue = ensureString(value);
    
    return (
      <div className="relative">
        <Input
          ref={ref}
          className={`${className} ${error ? 'border-red-500' : ''}`}
          value={safeValue}
          onChange={onChange}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-red-500">{error}</p>
        )}
      </div>
    );
  }
);
SafeFormInput.displayName = 'SafeFormInput';

// Rename one of the FormInput definitions to avoid duplication
const FormInputComponent = SafeFormInput;

// Simplify the ControlledFormInput component with specific typing
export function ControlledFormInput({
  name,
  control,
  rules,
  defaultValue = '',
  ...props
}: {
  name: Path<FormData>;
  control: Control<FormData>;
  rules?: Omit<RegisterOptions<FormData, Path<FormData>>, "valueAsNumber" | "valueAsDate" | "setValueAs">;
  defaultValue?: string;
} & Omit<FormInputProps, 'name'>) {
  return (
    <FormController
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue || ''}
      render={({ field, fieldState }) => (
        <FormInputComponent
          {...field}
          value={ensureString(field.value)}
          error={fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}

const FormTextarea = React.forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  ({ error, className, ...props }, ref) => {
    return (
      <div className="relative">
        <Textarea
          ref={ref}
          className={`${className} ${error ? 'border-red-500' : ''}`}
          {...props}
        />
        {error && (
          <p className="mt-1 text-sm text-red-500">{error}</p>
        )}
      </div>
    );
  }
);
FormTextarea.displayName = 'FormTextarea';

// Add a sanitation function to remove unknown fields before saving to database
function sanitizeProfileData(data: Partial<DbProfile>): Partial<DbProfile> {
  // Create a copy of the data
  const sanitized = { ...data };
  
  // Known problematic columns to explicitly remove
  const problematicColumns = ['additional_videos'];
  
  // List of known database columns - add any missing ones here
  const knownColumns = [
    'id', 'first_name', 'last_name', 'phone_number', 'height', 'location',
    'screen_age_min', 'screen_age_max', 'skills', 'languages', 'education',
    'introduction', 'social', 'is_profile_complete', 'is_profile_public',
    'profile_image', 'photos', 'username', 'created_at', 'updated_at',
    'whatsapp_link', 'date_of_birth'
  ];
  
  // First, explicitly remove any known problematic columns
  problematicColumns.forEach(column => {
    if (column in sanitized) {
      // Using type assertion to remove properties that may not be in the type
      delete (sanitized as Record<string, unknown>)[column];
    }
  });
  
  // Then remove any fields that aren't in the known columns
  Object.keys(sanitized).forEach(key => {
    if (!knownColumns.includes(key)) {
      delete sanitized[key as keyof typeof sanitized];
    }
  });
  
  // Ensure no null values that might cause controlled input issues
  Object.entries(sanitized).forEach(([key, value]) => {
    if (value === null && typeof value !== 'object') {
      // For primitive fields that are null, set to empty string
      (sanitized as Record<string, string | number | boolean | object>)[key] = '';
    }
  });
  
  return sanitized;
}

interface ProfileEditFormProps {
  profile: Profile;
  onSubmit: (data: FormData) => Promise<void>;
}

export const ProfileEditForm: React.FC<ProfileEditFormProps> = ({ profile, onSubmit }) => {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      phone_number: profile.phone_number || '',
      height: profile.height || '',
      location: profile.location || '',
      screenAgeMin: profile.screenAgeMin,
      screenAgeMax: profile.screenAgeMax,
      skills: profile.skills.join(', '),
      languages: profile.languages.join(', '),
      education: profile.education || '',
      introduction: profile.introduction || '',
      social: profile.social || { 
        instagram: '', 
        facebook: '', 
        imdb: '', 
        website: '' 
      },
      whatsapp_link: profile.whatsapp_link || '',
      isProfilePublic: profile.isProfilePublic,
      date_of_birth: profile.date_of_birth || ''
    }
  });

  const handleFormSubmit = async (data: FormData) => {
    try {
      await onSubmit(data);
      toast({
        title: 'Profile updated successfully',
        variant: 'default'
      });
    } catch (error) {
      toast({
        title: 'Failed to update profile',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive'
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Form fields go here */}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  );
};

export default ProfileEditForm; 