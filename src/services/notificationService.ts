import { supabase } from "@/integrations/supabase/client";
import { toast } from 'react-hot-toast';

// TypeScript types
interface ProfileViewNotificationData {
  viewedProfileId: string;
  viewerName?: string;
  viewerUsername?: string;
  viewerId?: string;
}

// Basic notification interface
export interface NotificationData {
  id: string;
  created_at: string;
  user_id: string;
  message: string;
  type: string;
  read: boolean;
  metadata?: any;
  title?: string;
}

// Database notification type from Supabase
interface DbNotification {
  id: string;
  user_id: string;
  title?: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
  metadata?: {
    viewer_id?: string;
    viewer_name?: string;
    timestamp?: string;
    [key: string]: any;
  };
}

// Define a more specific notification type with metadata
interface ProfileViewNotification {
  user_id: string;
  message: string;
  type: string;
  read: boolean;
  metadata: {
    viewer_id: string;
    viewer_name: string;
    timestamp: string;
  };
}

/**
 * Send a notification to a user
 */
export async function sendNotification(
  userId: string,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'error' | 'profile-view' = 'info',
  metadata?: any
) {
  if (!userId) {
    console.warn('No user ID provided for notification');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type,
        read: false,
        ...(metadata ? { metadata } : {})
      } as any);
      
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error sending notification:', error);
    // Don't throw the error, just return null to prevent app crashes
    return null;
  }
}

/**
 * Send a profile view notification
 * This handles the special case of profile views, which include metadata about the viewer
 */
export async function sendProfileViewNotification(
  profileId: string,
  viewerId: string,
  viewerName: string
) {
  try {
    console.log(`Sending profile view notification from ${viewerId} to ${profileId}`);
    
    // Input validation
    if (!profileId || !viewerId) {
      console.warn('Invalid profile or viewer ID for notification', { profileId, viewerId });
      return null;
    }
    
    // Don't send notifications if viewing your own profile
    if (profileId === viewerId) {
      console.log('User viewed their own profile, skipping notification');
      return null;
    }

    // Add timeout and retry logic for network resilience
    let attempts = 0;
    const maxAttempts = 2;
    
    while (attempts < maxAttempts) {
      try {
        attempts++;
        
        // Check if we sent this notification recently (last 24 hours)
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);

        const { data: existingNotifications, error: fetchError } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', profileId)
          .eq('type', 'profile_view')
          .gte('created_at', oneDayAgo.toISOString())
          .order('created_at', { ascending: false });

        if (fetchError) {
          // Session may be expired or network error
          if (fetchError.code === 'PGRST301' || 
              fetchError.code?.includes('JWT') ||
              fetchError.message?.includes('auth')) {
            console.error('Auth error checking for existing notifications:', fetchError);
            // Don't retry auth errors - likely expired token
            return null;
          }
          
          console.error('Error checking for existing notifications:', fetchError);
          // For network errors, retry
          if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 1000 * attempts));
            continue;
          }
        }

        // Check if this viewer has already viewed the profile in the last 24 hours
        if (existingNotifications && existingNotifications.length > 0) {
          const recentViewFromSameUser = existingNotifications.find(
            (notification: DbNotification) => {
              return notification.metadata?.viewer_id === viewerId;
            }
          );

          if (recentViewFromSameUser) {
            console.log('User already viewed this profile in the last 24 hours, skipping notification');
            return null;
          }
        }

        // Create notification
        const { data, error } = await supabase
          .from('notifications')
          .insert({
            user_id: profileId,
            message: `${viewerName || 'Someone'} viewed your profile`,
            type: 'profile_view',
            read: false,
            metadata: {
              viewer_id: viewerId,
              viewer_name: viewerName,
              timestamp: new Date().toISOString(),
            }
          } as any)
          .select()
          .single();

        if (error) {
          // Handle specific error cases
          if (error.code === 'PGRST301' || 
              error.code?.includes('JWT') ||
              error.message?.includes('auth')) {
            console.error('Auth error sending profile view notification:', error);
            return null;
          }
          
          console.error('Error sending profile view notification:', error);
          
          // For network errors, retry
          if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 1000 * attempts));
            continue;
          }
          
          throw error;
        }

        console.log('Profile view notification sent successfully:', data);
        return data;
      } catch (retryError) {
        console.error(`Attempt ${attempts} failed:`, retryError);
        
        if (attempts >= maxAttempts) throw retryError;
        
        // Wait before retrying
        await new Promise(r => setTimeout(r, 1000 * attempts));
      }
    }
    
    return null;
  } catch (error) {
    console.error('Failed to send profile view notification:', error);
    // Don't throw here - notification sending is non-critical
    // and shouldn't break the profile viewing experience
    return null;
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: string) {
  try {
    console.log('Marking all notifications as read for user:', userId);
    
    const { data, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false)
      .select();

    if (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error);
    toast.error('Failed to mark notifications as read. Please try again.');
    return [];
  }
}

/**
 * Mark a specific notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    console.log('Marking notification as read:', notificationId);
    
    const { data, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .select()
      .single();

    if (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to mark notification as read:', error);
    // Don't show toast for this error as it's non-critical
    return null;
  }
}

/**
 * Get user notifications
 */
export async function getNotifications(userId: string) {
  if (!userId) {
    console.log('No user ID provided for notifications');
    return [];
  }

  try {
    console.log('Fetching notifications for user:', userId);
    
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notifications:', error);
      // Don't throw, just return empty array to prevent UI errors
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    // Don't show toast error to avoid repeated error messages
    // Just return empty array instead
    return [];
  }
}

export async function deleteNotification(notificationId: string) {
  try {
    console.log('Deleting notification:', notificationId);
    
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }

    return { success: true };
  } catch (error) {
    console.error('Failed to delete notification:', error);
    toast.error('Failed to delete notification. Please try again.');
    return { success: false };
  }
}

export async function getUnreadNotificationsCount(userId: string) {
  try {
    console.log('Fetching unread notification count for user:', userId);
    
    const { data, error, count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) {
      console.error('Error fetching unread notification count:', error);
      throw error;
    }

    return count || 0;
  } catch (error) {
    console.error('Failed to fetch unread notification count:', error);
    // Don't show toast for this error as it's recurring in background
    return 0;
  }
} 