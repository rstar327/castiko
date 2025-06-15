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
    if (!profileId) {
      console.warn('Invalid profile ID for notification', { profileId });
      return null;
    }
    
    // Handle anonymous viewers
    const isAnonymousViewer = !viewerId || viewerId === 'anonymous';
    console.log('Viewer type:', isAnonymousViewer ? 'anonymous' : 'authenticated');
    
    // Don't send notifications if viewing your own profile (not relevant for anonymous viewers)
    if (!isAnonymousViewer && profileId === viewerId) {
      console.log('User viewed their own profile, skipping notification');
      return null;
    }

    // Strategy 1: Use the track_profile_view RPC function (most reliable approach)
    try {
      console.log('Strategy 1: Using track_profile_view RPC function');
      const { data: rpcData, error: rpcError } = await supabase.rpc('track_profile_view', {
        profile_id_param: profileId,
        viewer_id_param: isAnonymousViewer ? null : viewerId,
        viewer_name_param: viewerName || 'Someone',
        is_anonymous: isAnonymousViewer
      });
      
      if (!rpcError && rpcData && typeof rpcData === 'object' && 'success' in rpcData && (rpcData as any).success) {
        console.log('Successfully sent notification via RPC:', rpcData);
        return rpcData;
      }
      
      console.warn('RPC method failed, trying next strategy:', rpcError);
    } catch (e) {
      console.error('Error calling track_profile_view function:', e);
    }

    // Strategy 2: Use the force_insert_notification RPC function (simplified approach)
    try {
      console.log('Strategy 2: Using force_insert_notification RPC function');
      const { data: forceData, error: forceError } = await supabase.rpc('force_insert_notification', {
        user_id_param: profileId,
        title_param: 'Profile View',
        message_param: `${viewerName || 'Someone'} viewed your profile`
      });
      
      if (!forceError) {
        console.log('Successfully forced notification insertion:', forceData);
        return { success: true, notification_id: forceData };
      }
      
      console.warn('Force insert failed, trying next strategy:', forceError);
    } catch (e) {
      console.error('Error calling force_insert_notification function:', e);
    }

    // Strategy 3: Direct table insertion with retry logic
    console.log('Strategy 3: Direct table insertion with retry logic');
    
    // Create the notification with all fields
    const notificationData = {
      user_id: profileId,
      title: 'Profile View',
      message: `${viewerName || 'Someone'} viewed your profile`,
      type: 'info',
      read: false,
      metadata: {
        viewer_id: isAnonymousViewer ? 'anonymous' : viewerId,
        viewer_name: viewerName || 'Someone',  // Ensure viewer_name is always included
        timestamp: new Date().toISOString(),
      }
    };
    
    // Try multiple times with increasing delays
    let attempts = 0;
    const maxAttempts = 3;
    
    while (attempts < maxAttempts) {
      attempts++;
      console.log(`Attempt ${attempts} of ${maxAttempts} for direct insertion`);
      
      try {
        const { data, error } = await supabase
          .from('notifications')
          .insert(notificationData)
          .select()
          .single();

        if (!error) {
          console.log('Direct insertion successful:', data);
          return { success: true, notification_id: data.id };
        }
        
        console.error(`Attempt ${attempts} failed:`, error);
        
        // Wait before retrying (500ms, 1000ms, 2000ms)
        await new Promise(r => setTimeout(r, 500 * Math.pow(2, attempts-1)));
      } catch (err) {
        console.error(`Attempt ${attempts} exception:`, err);
      }
    }

    // Strategy 4: Last resort - simplified insertion with metadata
    console.log('Strategy 4: Last resort - simplified insertion with metadata');
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: profileId,
          title: 'Profile View',
          message: `${viewerName || 'Someone'} viewed your profile`,
          metadata: {
            viewer_name: viewerName || 'Someone'
          }
        })
        .select()
        .single();
        
      if (!error) {
        console.log('Simplified insertion with metadata successful:', data);
        return { success: true, notification_id: data.id };
      }
      
      console.error('Simplified insertion with metadata failed:', error);
      
      // Strategy 5: Absolute minimal insertion - last resort
      const { data: minData, error: minError } = await supabase
        .from('notifications')
        .insert({
          user_id: profileId,
          title: 'Profile View',
          message: 'Someone viewed your profile'
        })
        .select()
        .single();
      
      if (!minError) {
        console.log('Minimal insertion successful:', minData);
        return { success: true, notification_id: minData.id };
      }
      
      console.error('Minimal insertion failed:', minError);
    } catch (e) {
      console.error('Simplified insertion exception:', e);
    }
    
    console.error('All notification strategies failed');
    return { success: false, error: 'All notification strategies failed' };
  } catch (error) {
    console.error('Fatal error in profile view notification:', error);
    return { success: false, error: String(error) };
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

/**
 * Direct function to trigger a profile view notification without any checks
 * This is useful when other methods fail and you need to ensure a notification is sent
 */
export async function triggerProfileViewNotification(profileId: string, viewerName: string = 'Someone') {
  if (!profileId) {
    console.warn('Cannot send notification: Missing profile ID');
    return null;
  }

  try {
    console.log(`Triggering direct profile view notification to ${profileId} from ${viewerName}`);
    
    // First try using the force_insert_notification RPC function
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('force_insert_notification', {
        user_id_param: profileId,
        title_param: 'Profile View',
        message_param: `${viewerName} viewed your profile`
      });
      
      if (!rpcError) {
        console.log('RPC notification successful:', rpcData);
        return { id: rpcData, success: true };
      }
      
      console.error('RPC notification failed, trying direct insert:', rpcError);
    } catch (rpcE) {
      console.error('RPC function error:', rpcE);
    }
    
    // Simple insert with minimal data to maximize chance of success
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: profileId,
        title: 'Profile View',
        message: `${viewerName} viewed your profile`,
        type: 'info',
        read: false,
        created_at: new Date().toISOString()
      })
      .select()
      .single();
      
    if (error) {
      console.error('Direct notification failed:', error);
      
      // Last chance attempt - absolute minimal insert
      const { data: minimalData, error: minimalError } = await supabase
        .from('notifications')
        .insert({
          user_id: profileId,
          title: 'Profile View',
          message: 'Your profile was viewed'
        })
        .select()
        .single();
        
      if (minimalError) {
        console.error('Minimal notification failed:', minimalError);
        return null;
      }
      
      return minimalData;
    }
    
    console.log('Direct notification successful:', data);
    return data;
  } catch (error) {
    console.error('Failed to trigger direct notification:', error);
    return null;
  }
} 