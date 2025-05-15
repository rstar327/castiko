import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/auth";
import { Bell, Loader2, Eye, User, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

// Define the notification type to match the database schema
interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
  metadata?: {
    viewer_id?: string;
    viewer_name?: string;
    timestamp?: string;
    [key: string]: string | number | boolean | null | undefined;
  };
}

// Simple empty notifications page to verify the component loads correctly
export default function NotificationsPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const navigate = useNavigate();

  // Function to fetch notifications
  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      console.log("Fetching notifications for user:", user.id);
      
      // Improved fetch with better error handling and retry logic
      let success = false;
      let attempts = 0;
      const maxAttempts = 3;
      let notificationsData = null;
      
      while (!success && attempts < maxAttempts) {
        attempts++;
        console.log(`Fetch attempt ${attempts}/${maxAttempts}`);
        
        try {
          // Fetch notifications with more debugging info
          const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
            
          if (error) {
            console.error(`Error in fetch attempt ${attempts}:`, error);
            // Wait before retry (200ms, 400ms, 800ms)
            if (attempts < maxAttempts) {
              await new Promise(r => setTimeout(r, Math.pow(2, attempts-1) * 200));
            }
            continue;
          }
          
          notificationsData = data;
          success = true;
          console.log(`Successfully fetched ${data?.length || 0} notifications`);
        } catch (err) {
          console.error(`Exception in fetch attempt ${attempts}:`, err);
          if (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, Math.pow(2, attempts-1) * 200));
          }
        }
      }
      
      if (success && notificationsData) {
        console.log("Notifications data:", notificationsData);
        setNotifications(notificationsData);
      } else {
        setError("Failed to load notifications after multiple attempts. Please try again.");
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
      setLastRefresh(new Date());
    }
  };

  // Fetch notifications when component mounts or user changes
  useEffect(() => {
    fetchNotifications();
    
    // Set up real-time subscription to notifications
    if (user?.id) {
      console.log("Setting up real-time notification subscription for:", user.id);
      
      // 1. Force-enable Realtime for notifications table (if not already enabled)
      console.log("Ensuring Realtime is enabled for notifications table");
      (async () => {
        try {
          // Use RPC to enable realtime if you have permission, otherwise proceed silently
          await supabase.rpc('enable_realtime_for_notifications').catch(() => {
            console.log("RPC to enable realtime not available - continuing with subscription");
          });
        } catch (err) {
          console.log("Continuing with subscription after attempted realtime configuration");
        }
      })();
      
      // 2. Create a better channel configuration with debug info
      const channel = supabase
        .channel(`notifications:${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*', // Listen for all changes (insert, update, delete)
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log("⚡ Real-time notification event received:", payload);
            
            const { eventType, new: newRecord, old: oldRecord } = payload;
            
            if (eventType === 'INSERT') {
              // Add the new notification to the beginning of the list
              setNotifications(current => [newRecord as Notification, ...current]);
              console.log("✅ Added new notification from real-time event:", newRecord);
              
              // Show a toast notification
              toast.success(newRecord.message || "You have a new notification");
            } else if (eventType === 'UPDATE') {
              // Update the notification in the list
              setNotifications(current => 
                current.map(n => n.id === newRecord.id ? (newRecord as Notification) : n)
              );
              console.log("🔄 Updated notification from real-time event:", newRecord);
            } else if (eventType === 'DELETE') {
              // Remove the notification from the list
              setNotifications(current => 
                current.filter(n => n.id !== oldRecord.id)
              );
              console.log("🗑️ Removed notification from real-time event:", oldRecord);
            }
            
            // Update last refresh time
            setLastRefresh(new Date());
          }
        )
        .subscribe((status) => {
          console.log("Realtime subscription status:", status);
          
          if (status === 'SUBSCRIBED') {
            console.log("✅ Successfully subscribed to notifications channel");
            
            // Test the connection by forcing a manual refresh
            console.log("Testing realtime - forcing a manual fetch for verification");
            fetchNotifications();
          } else if (status === 'CHANNEL_ERROR') {
            console.error("❌ Error subscribing to notifications channel");
            
            // Try to reconnect with a new channel
            setTimeout(() => {
              console.log("🔄 Attempting to reconnect to notification channel");
              fetchNotifications(); // At least refresh notifications manually
            }, 5000);
          }
        });
        
      return () => {
        console.log("Cleaning up notification subscription");
        supabase.removeChannel(channel);
      };
    }
    
    return () => {
      // Cleanup function
    };
  }, [user?.id]);
  
  // Set up auto-refresh every 30 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      console.log("Auto-refreshing notifications...");
      fetchNotifications();
    }, 30000); // 30 seconds
    
    return () => {
      clearInterval(intervalId);
    };
  }, [user?.id]);
  
  // Function to retry loading notifications
  const retryFetch = () => {
    fetchNotifications();
  };
  
  // Function to manually refresh notifications
  const handleManualRefresh = () => {
    console.log("Manually refreshing notifications...");
    fetchNotifications();
  };
  
  // Function to mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);
        
      if (!error) {
        // Update local state
        setNotifications(notifications.map(n => 
          n.id === notificationId ? { ...n, read: true } : n
        ));
      }
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  };
  
  // Format notification time
  const formatNotificationTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      
      // If it's today, show time only
      const today = new Date();
      if (date.toDateString() === today.toDateString()) {
        return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
      
      // If it's yesterday, show "Yesterday"
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (date.toDateString() === yesterday.toDateString()) {
        return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
      
      // Otherwise use relative time
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (e) {
      return 'Recently';
    }
  };
  
  // Get icon based on notification type
  const getNotificationIcon = (notification: Notification) => {
    // Check if it's a profile view notification
    if (notification.title && notification.title.toLowerCase().includes('profile view')) {
      return <Eye className="h-5 w-5 text-purple-500" />;
    }
    
    // Default notification icon
    switch (notification.type) {
      case 'info':
        return <Bell className="h-5 w-5 text-blue-500" />;
      case 'success':
        return <Bell className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <Bell className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <Bell className="h-5 w-5 text-red-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  // Format notification message with metadata if available
  const formatNotificationMessage = (notification: Notification) => {
    // For profile view notifications, we can enhance the display with metadata
    if (notification.title && notification.title === 'Profile View') {
      // If metadata.viewer_name is available, use it
      if (notification.metadata?.viewer_name) {
        return `${notification.metadata.viewer_name} viewed your profile`;
      }
      
      // If metadata is missing but the message contains the viewer's name, use the message directly
      if (notification.message && notification.message.includes('viewed your profile')) {
        return notification.message;
      }
      
      // Fallback for legacy notifications without proper metadata or message
      return 'Someone viewed your profile';
    }
    
    // Return the original message for other types
    return notification.message || 'You have a notification';
  };

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center">
          <Bell className="mr-2 h-5 w-5" />
          Notifications
        </h1>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            onClick={handleManualRefresh}
            className="text-sm"
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
          </Button>
          <Button 
            variant="outline" 
            onClick={() => navigate('/my-profile')}
            className="text-sm"
          >
            Back to Profile
          </Button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8 text-center">
          <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Error</h2>
          <p className="text-gray-500 mb-4">
            {error}
          </p>
          <Button 
            variant="outline" 
            onClick={retryFetch}
            className="text-sm"
          >
            Retry
          </Button>
        </div>
      ) : notifications.length > 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 divide-y divide-gray-100">
          {notifications.map((notification) => (
            <div 
              key={notification.id} 
              className={`p-4 hover:bg-gray-50 transition-colors ${notification.read ? 'opacity-70' : ''}`}
              onClick={() => !notification.read && markAsRead(notification.id)}
            >
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  {getNotificationIcon(notification)}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{formatNotificationMessage(notification)}</p>
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <Calendar className="h-3 w-3 mr-1" />
                    {formatNotificationTime(notification.created_at)}
                    {!notification.read && (
                      <span className="ml-2 bg-purple-500 h-2 w-2 rounded-full"></span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
          <div className="p-3 text-xs text-center text-gray-400 border-t">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8 text-center">
          <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Notifications</h2>
          <p className="text-gray-500 mb-4">
            You don't have any notifications yet.
          </p>
          <div className="text-xs text-gray-400 mt-8">
            Last checked: {lastRefresh.toLocaleTimeString()}
          </div>
        </div>
      )}
      
      
    </div>
  );
} 