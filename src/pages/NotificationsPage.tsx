import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useAuth } from "@/context/auth";
import { toast } from "react-hot-toast";
import { Bell, CheckCircle2, Info, AlertCircle, X, Loader2 } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Use the database type definition
import { Database } from "@/integrations/supabase/types";

// Define the notification type based on the database schema
type Notification = Database['public']['Tables']['notifications']['Row'];

// Add CSS for smoother transitions
const cssTransitionStyles = {
  notification: 'transition-all duration-300 ease-in-out transform',
  skeleton: 'animate-pulse transition-opacity duration-500',
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  
  // Use a ref to track if we've already shown the toast to prevent multiple toasts
  const hasShownErrorToast = useRef(false);
  // Use a ref to track if the component is mounted
  const isMounted = useRef(true);
  // Use a ref to track the last fetch time to prevent excessive fetching
  const lastFetchTime = useRef(0);
  // Use a ref to store the current user ID to detect changes
  const prevUserId = useRef<string | undefined>(undefined);
  // Track if we're currently in the process of loading notifications
  const isLoadingRef = useRef(false);

  // Determine if user is authenticated yet
  const isAuthenticated = useMemo(() => !!user?.id, [user?.id]);

  // Debounce state updates to prevent rapid UI changes
  const debouncedSetLoading = useCallback((value: boolean) => {
    if (!isMounted.current) return;
    
    // Only change loading state after a delay to prevent flickering
    const timer = setTimeout(() => {
      if (isMounted.current) {
        setIsLoading(value);
        isLoadingRef.current = value;
      }
    }, value ? 0 : 300); // No delay when setting to true, but delay when setting to false
    
    return () => clearTimeout(timer);
  }, []);

  // Use useCallback to prevent recreating the function on every render
  const fetchNotifications = useCallback(async (force = false) => {
    // Prevent function from running if:
    // 1. User is not authenticated
    // 2. Component is unmounted
    // 3. Already loading and not forced
    if (!user?.id || !isMounted.current) {
      debouncedSetLoading(false);
      if (isRetrying) setIsRetrying(false);
      return;
    }

    // Prevent duplicate fetches
    if (isLoadingRef.current && !force) {
      return;
    }

    // Prevent fetching too frequently (at least 2 seconds between fetches)
    const now = Date.now();
    if (!force && now - lastFetchTime.current < 2000) {
      if (isRetrying) setIsRetrying(false);
      return;
    }
    
    // Set loading state and track when we start fetching
    isLoadingRef.current = true;
    debouncedSetLoading(true);
    lastFetchTime.current = now;

    try {
      // Only set error to null if we're starting a new fetch
      if (error) setError(null);
      
      const { data, error: fetchError } = await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      // Only update state if the component is still mounted
      if (isMounted.current) {
        // Use functional update to avoid dependency on the current state
        setNotifications(prev => {
          // Only update if the data has actually changed
          const hasChanged = !prev || 
            prev.length !== data?.length || 
            JSON.stringify(prev) !== JSON.stringify(data);
          
          return hasChanged ? (data || []) : prev;
        });
        
        setRetryCount(0); // Reset retry count on success
        hasShownErrorToast.current = false; // Reset toast flag on success
        setInitialLoadComplete(true);
        if (isRetrying) {
          setIsRetrying(false);
          toast.success("Successfully retrieved notifications");
        }
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
      
      // Only update state if the component is still mounted
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : "Failed to load notifications");
        
        // Only show toast once, not continuously, unless we're retrying
        if (!hasShownErrorToast.current || isRetrying) {
        toast.error("Failed to load notifications");
          hasShownErrorToast.current = true;
        }
        
        if (isRetrying) {
          setIsRetrying(false);
        }
      }
      } finally {
      // Only update state if the component is still mounted
      if (isMounted.current) {
        debouncedSetLoading(false);
        isLoadingRef.current = false;
      }
    }
  }, [user, error, debouncedSetLoading, isRetrying]);

  // Set up cleanup function to prevent state updates after unmount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Effect to handle initial fetch
  useEffect(() => {
    // Clear timeout on component unmount
    let fetchTimeout: NodeJS.Timeout;
    
    // Fetch on component mount if user is available
    if (user?.id && isMounted.current && !initialLoadComplete) {
      // Small delay to ensure component is fully mounted and stabilized
      fetchTimeout = setTimeout(() => {
        if (isMounted.current) {
          fetchNotifications(true);
        }
      }, 100);
    }
    
    return () => {
      if (fetchTimeout) clearTimeout(fetchTimeout);
    };
  }, [user?.id, fetchNotifications, initialLoadComplete]);

  // Effect to handle user changes
  useEffect(() => {
    // Check if user ID changed
    if (user?.id !== prevUserId.current) {
      prevUserId.current = user?.id;
      
      // Reset state when user changes
      if (isMounted.current) {
        setNotifications([]);
        setError(null);
        setInitialLoadComplete(false);
        setRetryCount(0);
        setIsRetrying(false);
      }
      
      // Force fetch with new user after a small delay to allow state to stabilize
      if (user?.id) {
        setTimeout(() => {
          if (isMounted.current) {
            debouncedSetLoading(true);
            fetchNotifications(true);
          }
        }, 200);
      } else {
        debouncedSetLoading(false);
      }
    }
  }, [user?.id, fetchNotifications, debouncedSetLoading]);

  // Direct retry handler function that doesn't use retryCount
  // to avoid dependency issues and prevent multiple effect triggers
  const directRetry = useCallback(async () => {
    if (!user?.id || !isMounted.current || isRetrying || isLoadingRef.current) return;
    
    setIsRetrying(true);
    
    // Small delay to ensure visual feedback of retry
    const retryTimer = setTimeout(() => {
      if (isMounted.current) {
        fetchNotifications(true);
      }
    }, 500);
    
    return () => clearTimeout(retryTimer);
  }, [user?.id, fetchNotifications, isRetrying]);

  // Handle retry button click
  const handleRetry = useCallback(() => {
    if (!isMounted.current || isRetrying || isLoadingRef.current || retryCount >= 3) return;
    
    setRetryCount(prev => prev + 1);
    directRetry();
  }, [directRetry, isRetrying, retryCount]);

  // Use a stable function reference for notification actions
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!user?.id || !isMounted.current) return;

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId)
        .eq("user_id", user.id);

      if (error) throw error;

      // Only update state if the component is still mounted
      if (isMounted.current) {
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, read: true } : n
        )
      );
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      if (isMounted.current) {
      toast.error("Failed to update notification");
      }
    }
  }, [user?.id]);

  // Use a stable function reference for marking all as read
  const markAllAsRead = useCallback(async () => {
    if (!user?.id || !isMounted.current) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Only update state if the component is still mounted
      if (isMounted.current) {
        // Update local state to reflect all notifications as read
        setNotifications(prev => 
          prev.map(n => ({ ...n, read: true }))
        );
        
        toast.success("All notifications marked as read");
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      if (isMounted.current) {
        toast.error("Failed to mark all notifications as read");
      }
    }
  }, [user?.id]);

  // Memoize the notification icon function to prevent unnecessary re-renders
  const getNotificationIcon = useCallback((type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <X className="w-5 h-5 text-red-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  }, []);

  // Memoize notification list to prevent unnecessary re-renders
  const notificationsList = useMemo(() => {
    return notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cn(
          'bg-white rounded-lg shadow p-4',
          cssTransitionStyles.notification,
                    !notification.read && 'bg-blue-50'
                  )}
                >
                  <div className="flex items-start gap-4">
          {getNotificationIcon(notification.type)}
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{notification.title}</h3>
                      <p className="text-gray-600 mt-1">{notification.message}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm text-gray-500">
                          {new Date(notification.created_at).toLocaleDateString()}
                        </span>
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                          >
                            Mark as read
                          </Button>
                        )}
                      </div>
          </div>
        </div>
      </div>
    ));
  }, [notifications, getNotificationIcon, markAsRead]);

  // Memoize loading skeletons to prevent unnecessary re-renders
  const loadingSkeletons = useMemo(() => {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`bg-white rounded-lg shadow p-4 ${cssTransitionStyles.skeleton}`}>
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
  }, []);

  // Memoize empty state to prevent unnecessary re-renders
  const emptyState = useMemo(() => {
    return (
      <div className={`bg-white rounded-lg shadow p-8 text-center ${cssTransitionStyles.notification}`}>
        <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">No notifications yet</h2>
        <p className="text-gray-600">
          When you receive notifications, they will appear here.
        </p>
      </div>
    );
  }, []);

  // Memoize error state to prevent unnecessary re-renders
  const errorState = useMemo(() => {
    if (!error) return null;
    
    return (
      <Alert variant="destructive" className="mb-6 transition-opacity duration-300">
        <AlertTitle className="flex items-center">
          <AlertCircle className="h-4 w-4 mr-2" />
          Error Loading Notifications
        </AlertTitle>
        <AlertDescription className="mt-2">
          <p>{error}</p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRetry} 
            className="mt-2"
            disabled={isLoading || isRetrying || retryCount >= 3}
          >
            {isRetrying ? (
              <span className="flex items-center">
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Retrying...
              </span>
            ) : retryCount >= 3 ? (
              "Maximum retries reached"
            ) : (
              `Retry (${retryCount}/3)`
            )}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }, [error, handleRetry, isLoading, isRetrying, retryCount]);

  // Determine main content based on loading and data states
  const mainContent = useMemo(() => {
    // Special case for user not authenticated yet
    if (!isAuthenticated) {
      return (
        <div className={`bg-white rounded-lg shadow p-8 text-center ${cssTransitionStyles.notification}`}>
          <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to view notifications</h2>
          <p className="text-gray-600">
            Please sign in to view your notifications.
          </p>
        </div>
      );
    }
    
    // Show loading skeletons only on initial load, not during retries or user changes
    if (isLoading && !initialLoadComplete) {
      return loadingSkeletons;
    }

    if (!isLoading && notifications.length === 0 && !error) {
      return emptyState;
    }

    return <div className="space-y-4">{notificationsList}</div>;
  }, [isAuthenticated, isLoading, initialLoadComplete, notifications.length, error, loadingSkeletons, emptyState, notificationsList]);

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
            {notifications.length > 0 && (
              <Button
                variant="outline"
                onClick={markAllAsRead}
                disabled={isLoading || isRetrying}
                className="transition-opacity duration-200"
              >
                Mark all as read
              </Button>
            )}
          </div>

          {/* Error message display */}
          {errorState}

          {/* Retry indicator */}
          {isRetrying && (
            <div className="flex justify-center items-center py-4 mb-4 bg-blue-50 rounded-md transition-all">
              <Loader2 className="h-5 w-5 mr-2 animate-spin text-primary" />
              <span className="text-primary font-medium">Retrying...</span>
            </div>
          )}

          {/* Main content wrapped in div with smooth transition */}
          <div className="transition-opacity duration-300 ease-in-out">
            {mainContent}
          </div>
        </div>
      </div>
    </>
  );
} 