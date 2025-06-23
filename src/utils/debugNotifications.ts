import { supabase } from '@/integrations/supabase/client';

/**
 * Debug utility to test notification system step by step
 */
export const debugNotificationSystem = async () => {
  console.log('🔍 Starting notification system debug...');
  
  try {
    // Step 1: Check if we can connect to Supabase
    console.log('Step 1: Testing Supabase connection...');
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error('❌ Supabase auth error:', authError);
      return false;
    }
    console.log('✅ Supabase connection working');
    console.log('Current user:', authData.user?.id || 'Anonymous');
    
    // Step 2: Check if notifications table exists and is accessible
    console.log('Step 2: Testing notifications table access...');
    const { data: tableTest, error: tableError } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true });
      
    if (tableError) {
      console.error('❌ Cannot access notifications table:', tableError);
      return false;
    }
    console.log('✅ Notifications table accessible, count:', tableTest);
    
    // Step 3: Test basic notification insertion
    console.log('Step 3: Testing notification insertion...');
    if (authData.user?.id) {
      const testNotification = {
        user_id: authData.user.id,
        title: 'Debug Test',
        message: 'This is a debug test notification',
        type: 'info',
        read: false
      };
      
      const { data: insertData, error: insertError } = await supabase
        .from('notifications')
        .insert(testNotification)
        .select()
        .single();
        
      if (insertError) {
        console.error('❌ Cannot insert notification:', insertError);
        return false;
      }
      console.log('✅ Notification inserted successfully:', insertData);
      
      // Step 4: Test notification retrieval
      console.log('Step 4: Testing notification retrieval...');
      const { data: retrieveData, error: retrieveError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', authData.user.id)
        .order('created_at', { ascending: false })
        .limit(5);
        
      if (retrieveError) {
        console.error('❌ Cannot retrieve notifications:', retrieveError);
        return false;
      }
      console.log('✅ Notifications retrieved successfully:', retrieveData);
      
      // Step 5: Test real-time subscription
      console.log('Step 5: Testing real-time subscription...');
      const channel = supabase
        .channel(`debug-notifications:${authData.user.id}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${authData.user.id}`
        }, (payload) => {
          console.log('🔔 Real-time notification received:', payload);
        })
        .subscribe((status) => {
          console.log('📡 Real-time subscription status:', status);
        });
        
      // Insert another test notification to test real-time
      setTimeout(async () => {
        console.log('Step 6: Testing real-time with new notification...');
        const { error: rtError } = await supabase
          .from('notifications')
          .insert({
            user_id: authData.user.id,
            title: 'Real-time Test',
            message: 'Testing real-time notifications',
            type: 'info'
          });
          
        if (rtError) {
          console.error('❌ Real-time test failed:', rtError);
        } else {
          console.log('✅ Real-time test notification sent');
        }
        
        // Clean up
        setTimeout(() => {
          channel.unsubscribe();
          console.log('🧹 Debug session completed');
        }, 3000);
      }, 2000);
      
      return true;
    } else {
      console.log('ℹ️ No authenticated user found for full testing');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Debug failed with exception:', error);
    return false;
  }
};

// Make it available globally
if (typeof window !== 'undefined') {
  (window as any).debugNotificationSystem = debugNotificationSystem;
} 