import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import type { DbProfile } from "@/types/database.types";

interface ProfileViewProps {
  username?: string;
}

// Add a helper function to convert database data to DbProfile
function mapToDbProfile(data: any): DbProfile {
  // Map the database result to DbProfile with all required fields
  return {
    ...data,
    // Add any required properties that might be missing
    username: data.username || '',
    date_of_birth: data.date_of_birth || null,
    height: data.height || null,
    // Ensure arrays are properly handled
    skills: data.skills || [],
    languages: data.languages || [],
    // This ensures the type checks pass
  } as DbProfile;
}

// Add proper type handling for setting the profile state
// Create a function to ensure the data conforms to DbProfile
function ensureDbProfile(data: any): DbProfile {
  return {
    ...data,
    username: data.username || '',
    date_of_birth: data.date_of_birth || null
  };
}

export function ProfileView({ username }: ProfileViewProps) {
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('username', username || '')
          .single();

        if (error) throw error;
        
        if (data) {
          // Use the mapping function to ensure type compatibility
          setProfile(ensureDbProfile(data));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }

    if (username) {
      fetchProfile();
    }
  }, [username]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-4 w-[150px]" />
            </div>
          </div>
        </CardHeader>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-500">
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            Profile not found
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center space-x-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={profile.profile_image} alt={profile.first_name} />
            <AvatarFallback>{profile.first_name?.[0]}{profile.last_name?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-2xl font-bold">{profile.first_name} {profile.last_name}</h2>
            <p className="text-muted-foreground">@{profile.username}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {profile.introduction && (
          <p className="mb-4 text-muted-foreground">{profile.introduction}</p>
        )}
        
        {profile.location && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Location</h3>
            <p>{profile.location}</p>
          </div>
        )}

        {profile.skills && profile.skills.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill, index) => (
                <Badge key={index} variant="secondary">{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        {profile.languages && profile.languages.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Languages</h3>
            <div className="flex flex-wrap gap-2">
              {profile.languages.map((language, index) => (
                <Badge key={index} variant="outline">{language}</Badge>
              ))}
            </div>
          </div>
        )}

        {profile.education && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Education</h3>
            <p>{profile.education}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 