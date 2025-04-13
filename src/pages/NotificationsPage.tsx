import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/auth";
import { toast } from "react-hot-toast";
import { Bell, CheckCircle2, Info, AlertCircle, X, Loader2, Eye, ArrowRight, RefreshCw } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { format, formatDistanceToNow } from 'date-fns';
import { useNavigate } from "react-router-dom";
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from "@/services/notificationService";
import SimpleFooter from '@/components/shared/SimpleFooter';

// Use the database type definition
import { Database } from "@/integrations/supabase/types";

// Define the notification type based on the database schema
type Notification = Database['public']['Tables']['notifications']['Row'];

// Define notification metadata type
interface NotificationMetadata {
  viewer_username?: string;
  viewer_id?: string;
  viewer_name?: string;
  timestamp?: string;
  [key: string]: unknown;
}

// Helper to format dates intelligently
const formatNotificationDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  
  // If the notification is from today, show relative time (e.g. "2 hours ago")
  if (date.toDateString() === now.toDateString()) {
    return formatDistanceToNow(date, { addSuffix: true });
  }
  
  // If the notification is from yesterday, show "Yesterday at XX:XX"
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${format(date, 'h:mm a')}`;
  }
  
  // Otherwise show full date and time
  return format(date, 'MMM d, yyyy, h:mm a');
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [hasError, setHasError] = useState(false);
  const navigate = useNavigate();
  
  // Track if the component is mounted
  const isMounted = useRef(true);
  // Prevent multiple fetches
  const isCurrentlyFetching = useRef(false);
  // Track fetch attempts for backoff
  const fetchAttempts = useRef(0);
  const maxFetchAttempts = 2; // Lower maximum attempts
  // Track last fetch time to prevent excessive retries
  const lastFetchTime = useRef(0);
  // Minimum time between fetches in ms (5 seconds)
  const minFetchInterval = 5000;
  
  // Fetch notifications with debounce and backoff
  const fetchNotifications = useCallback(async () => {
    // If no user, not mounted, or already fetching, don't proceed
    if (!user?.id || !isMounted.current || isCurrentlyFetching.current) return;
    
    console.log("Starting notification fetch for user:", user.id);
    
    // Check if we're fetching too frequently
    const now = Date.now();
    if (now - lastFetchTime.current < minFetchInterval && fetchAttempts.current > 0) {
      console.log("Throttling notification requests");
      return;
    }
    
    // Set fetching flag to prevent parallel requests
    isCurrentlyFetching.current = true;
    lastFetchTime.current = now;

    try {
      // Set loading state at the beginning of the fetch
      if (isMounted.current) {
        setIsLoading(true);
        setHasError(false);
      }
      
      // Implement exponential backoff for retries
      if (fetchAttempts.current > 0) {
        const backoffTime = Math.min(1000 * Math.pow(2, fetchAttempts.current - 1), 5000);
        await new Promise(resolve => setTimeout(resolve, backoffTime));
      }
      
      // Fetch the data
      console.log("Fetching notifications data...");
      const data = await getNotifications(user.id);
      console.log("Received notifications:", data?.length || 0);
      
      // Only update state if component is still mounted
      if (isMounted.current) {
        setNotifications(data || []);
        fetchAttempts.current = 0;
        setIsInitialized(true);
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
      
      if (isMounted.current) {
        fetchAttempts.current++;
        // Always show empty state instead of error state
        setNotifications([]);
        setIsInitialized(true);
        
        // Set error state but only for UI, don't show toast
        if (fetchAttempts.current >= maxFetchAttempts) {
          setHasError(true);
        }
        
        setIsLoading(false);
      }
    } finally {
      // Reset fetching flag after a short delay to prevent rapid retries
      setTimeout(() => {
        if (isMounted.current) {
          isCurrentlyFetching.current = false;
          console.log("Notification fetch complete, ready for next fetch");
        }
      }, 500);
    }
  }, [user?.id]); // Only depend on user ID
  
  // Set up real-time subscription to notifications - stabilize with useCallback
  const setupRealtimeSubscription = useCallback(() => {
    if (!user?.id || isSubscribed) return;
    
    try {
      console.log("Setting up real-time subscription for notifications");
      
      // Subscribe to changes in the notifications table for current user
      const channel = supabase
        .channel('notifications-changes')
        .on('postgres_changes', 
          { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'notifications',
            filter: `user_id=eq.${user.id}` 
          }, 
          (payload) => {
            try {
              // A new notification was added
              const newNotification = payload.new as Notification;
              
              if (isMounted.current) {
                console.log("Received real-time notification:", newNotification.id);
                // Add it to our local state
                setNotifications(prev => [newNotification, ...prev]);
              }
            } catch (err) {
              console.error("Error processing real-time notification:", err);
            }
          });
      
      // Set up error handling for the channel - remove .on('error') and use .on instead with event 'system' 
      // which handles both subscription status and errors
      channel.on('system', { event: 'error' }, (payload) => {
        console.error("Supabase real-time channel error:", payload);
      });
      
      // Subscribe to the channel
      channel.subscribe((status) => {
        console.log("Supabase real-time subscription status:", status);
        
        if (status === 'SUBSCRIBED' && isMounted.current) {
          setIsSubscribed(true);
        }
      });
      
      // Return cleanup function
      return () => {
        console.log("Cleaning up real-time subscription");
        channel.unsubscribe();
        if (isMounted.current) {
          setIsSubscribed(false);
        }
      };
    } catch (error) {
      console.error("Error setting up realtime subscription:", error);
      // Don't display error to user, just fail silently
      return undefined;
    }
  }, [user?.id, isSubscribed]); // Only depend on user ID and subscription state
  
  // Initial setup and cleanup - single responsibility with visibility handling
  useEffect(() => {
    console.log('Setting up NotificationsPage component');
    isMounted.current = true;
    
    // Add visibility change handler to properly handle tab switching
    const handleVisibilityChange = () => {
      try {
        if (document.visibilityState === 'visible' && isMounted.current) {
          console.log('Tab became visible, refreshing notification state');
          // Don't immediately re-fetch, just ensure state is consistent
          if (user?.id && !isCurrentlyFetching.current && fetchAttempts.current === 0) {
            // Wait a small delay before fetching to ensure all React state is settled
            setTimeout(() => {
              if (isMounted.current) {
                fetchNotifications();
              }
            }, 300);
          }
        }
      } catch (err) {
        console.error('Error handling visibility change:', err);
      }
    };
    
    // Add visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Set up this cleanup function to run when component unmounts
    return () => {
      console.log('Cleaning up NotificationsPage component');
      isMounted.current = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      
      // Cancel any pending fetches
      isCurrentlyFetching.current = false;
    };
  }, []); // Empty dependency array - run once on mount
  
  // Combined loading and initialization effect - FINAL FIX FOR INFINITE RENDERING
  useEffect(() => {
    // Only run this effect when user ID changes
    if (user?.id) {
      // Important: Only fetch if not already fetching
      if (!isCurrentlyFetching.current) {
        console.log("Initializing notifications for user:", user.id);
        // Reset fetch attempts
        fetchAttempts.current = 0;
        
        // Call fetchNotifications - don't directly use state setters here
        // Wrap in try-catch to prevent uncaught errors
        try {
          fetchNotifications();
        } catch (err) {
          console.error("Error initializing notifications:", err);
          // Make sure loading state is reset
          if (isMounted.current) {
            setIsLoading(false);
            setIsInitialized(true);
            setHasError(true);
          }
        }
      }
    } else {
      // If no user, just set states directly
      console.log("No user, setting initialized state directly");
      // Use a more direct approach to prevent re-renders
      if (isLoading || !isInitialized) {
        // Batch these updates together to minimize re-renders
        setTimeout(() => {
          if (isMounted.current) {
            setIsLoading(false);
            setIsInitialized(true);
          }
        }, 0);
      }
    }
    
  // Remove fetchNotifications from dependencies - it's stable because of useCallback
  // and won't actually change between renders
  }, [user?.id]); // Only depend on user ID which is stable
  
  // Handle subscription separately from data fetching
  useEffect(() => {
    if (!user?.id || isSubscribed) return;
    
    const cleanup = setupRealtimeSubscription();
    
    return () => {
      if (cleanup) cleanup();
    };
  }, [user?.id, isSubscribed, setupRealtimeSubscription]);
  
  // Mark notification as read
  const handleMarkAsRead = async (notificationId: string) => {
    if (!user?.id) return;
    
    try {
      await markNotificationAsRead(notificationId);
      
      // Update local state
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
      // Silently fail - don't show error toast to user
    }
  };
  
  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    if (!user?.id || notifications.length === 0) return;
    
    try {
      await markAllNotificationsAsRead(user.id);
      
      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      // Silently fail - don't show error toast to user
    }
  };
  
  // Add a function to handle manual retry
  const handleRetry = () => {
    if (isCurrentlyFetching.current) return;
    
    fetchAttempts.current = 0;
    fetchNotifications();
  };
  
  // Determine notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <X className="w-5 h-5 text-red-500" />;
      case 'profile_view':
      case 'profile-view':
        return <Eye className="w-5 h-5 text-blue-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };
  
  // Navigate to a user's profile when clicking on profile view notification
  const navigateToProfile = (username: string) => {
    navigate(`/profile/${username}`);
  };
  
  // Render loading skeleton
  const renderLoadingSkeleton = () => (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-lg shadow p-4 animate-pulse">
            <div className="flex gap-4">
              <Skeleton className="w-10 h-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </div>
              ))}
      </div>
    );
  
  // Render empty state
  const renderEmptyState = () => (
    <div className="bg-white rounded-lg shadow p-8 text-center">
        <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
      <h2 className="text-xl font-semibold text-gray-900 mb-2">No Notifications Right Now</h2>
        <p className="text-gray-600">
        When someone views your profile, you'll receive a notification here.
        </p>
      </div>
    );
  
  // Render error state - only shown when we've exhausted retries
  const renderErrorState = () => (
    <div className="bg-white rounded-lg shadow p-8 text-center">
      <div className="w-12 h-12 mx-auto mb-4 text-gray-400 flex items-center justify-center">
        <Bell className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">No Notifications Right Now</h2>
      <p className="text-gray-600 mb-4">
        When someone views your profile, you'll receive a notification here.
      </p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRetry} 
        className="mx-auto flex items-center gap-2"
        disabled={isCurrentlyFetching.current}
      >
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
    </div>
  );
  
  // Render a notification
  const renderNotification = (notification: Notification) => {
    // Check if notification is a profile view and parse any embedded data
    const isProfileView = notification.type === 'profile_view' || notification.type === 'profile-view';
    let viewerUsername = '';
    
    try {
      // Use type assertion to access metadata since it's not in the type definition
      const notificationWithMetadata = notification as Notification & { metadata?: NotificationMetadata };
      if (notificationWithMetadata.metadata && typeof notificationWithMetadata.metadata === 'object') {
        const metadata = notificationWithMetadata.metadata;
        if (metadata.viewer_username) {
          viewerUsername = metadata.viewer_username;
        }
      }
    } catch (e) {
      console.error('Error parsing notification metadata:', e);
    }
    
    return (
      <div
        key={notification.id}
        className={cn(
          'bg-white rounded-lg shadow p-4 transition-all duration-300',
          !notification.read && 'bg-blue-50 border-l-4 border-blue-500'
        )}
      >
        <div className="flex items-start gap-4">
          {getNotificationIcon(notification.type)}
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{notification.title || 'Notification'}</h3>
            <p className="text-gray-600 mt-1">{notification.message}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm text-gray-500">
                {formatNotificationDate(notification.created_at)}
              </span>
              <div className="flex gap-2">
                {isProfileView && viewerUsername && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateToProfile(viewerUsername)}
                    className="flex items-center gap-1"
                  >
                    View Profile <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                )}
                
                {!notification.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkAsRead(notification.id)}
                  >
                    Mark as read
          </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };
  
  // Determine if a user is authenticated
  const isAuthenticated = !!user?.id;
  
  // Render unauthenticated state
  const renderUnauthenticated = () => (
    <div className="bg-white rounded-lg shadow p-8 text-center">
          <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to view notifications</h2>
          <p className="text-gray-600">
            Please sign in to view your notifications.
          </p>
        </div>
      );

  return (
    <>
      <Navbar />
      <div className="pt-16 min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Bell className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-semibold text-gray-900">Notifications</h1>
            </div>
            
            {notifications.some(n => !n.read) && (
              <Button
                variant="outline"
                onClick={handleMarkAllAsRead}
                disabled={isLoading}
              >
                Mark all as read
              </Button>
            )}
          </div>

          {/* Main content */}
          <div className="space-y-4">
            {!isAuthenticated && renderUnauthenticated()}
            
            {isAuthenticated && (
              <>
                {isLoading && !isInitialized ? (
                  renderLoadingSkeleton()
                ) : (
                  <>
                    {hasError ? (
                      renderErrorState()
                    ) : notifications.length === 0 ? (
                      renderEmptyState()
                    ) : (
                      <div className="space-y-4">
                        {notifications.map(renderNotification)}
            </div>
          )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <SimpleFooter />
    </>
  );
} 