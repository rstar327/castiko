import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/auth";
import { Bell, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

// Define the notification type to match the database schema
interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

// Simple empty notifications page to verify the component loads correctly
export default function NotificationsPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoading(true);
        
        // Simple data fetch to test if the component works
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
          
        if (!error) {
          setNotifications(data || []);
        }
      } catch (err) {
        console.error("Error fetching notifications:", err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
    
    return () => {
      // Cleanup function
    };
  }, [user?.id]);

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center">
          <Bell className="mr-2 h-5 w-5" />
          Notifications
        </h1>
        <Button 
          variant="outline" 
          onClick={() => navigate('/my-profile')}
          className="text-sm"
        >
          Back to Profile
        </Button>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : notifications.length > 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 divide-y divide-gray-100">
          {notifications.map((notification) => (
            <div 
              key={notification.id} 
              className="p-4 hover:bg-gray-50 transition-colors"
            >
              <p className="font-medium">{notification.message}</p>
              <p className="text-sm text-gray-500">{new Date(notification.created_at).toLocaleString()}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8 text-center">
          <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Notifications</h2>
          <p className="text-gray-500 mb-4">
            You don't have any notifications yet.
          </p>
        </div>
      )}
    </div>
  );
} 