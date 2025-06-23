import { supabase } from '@/integrations/supabase/client';
import { triggerProfileViewNotification } from '@/services/notificationService';

/**
 * Test function to manually verify notification system is working
 * This can be called from browser console for debugging
 */
export const testNotificationSystem = async (profileId: string, viewerName: string = 'Test User') => {
  console.log('🧪 Testing notification system...');
  
  try {
    // Test 1: Direct database insert
    console.log('Test 1: Direct database insert');
    const { data: directData, error: directError } = await supabase
      .from('notifications')
      .insert({
        user_id: profileId,
        title: 'Test Notification',
        message: `${viewerName} - Direct insert test`,
        type: 'info'
      })
      .select()
      .single();
      
    if (directError) {
      console.error('❌ Direct insert failed:', directError);
    } else {
      console.log('✅ Direct insert successful:', directData);
    }
    
    // Test 2: Service function
    console.log('Test 2: Service function test');
    const serviceResult = await triggerProfileViewNotification(profileId, `${viewerName} - Service test`);
    
    if (serviceResult) {
      console.log('✅ Service function successful:', serviceResult);
    } else {
      console.error('❌ Service function failed');
    }
    
    // Test 3: Check if notifications exist
    console.log('Test 3: Checking existing notifications');
    const { data: existingNotifications, error: fetchError } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profileId)
      .order('created_at', { ascending: false })
      .limit(5);
      
    if (fetchError) {
      console.error('❌ Failed to fetch notifications:', fetchError);
    } else {
      console.log('✅ Recent notifications:', existingNotifications);
    }
    
    return {
      directInsert: !directError,
      serviceFunction: !!serviceResult,
      notificationsCount: existingNotifications?.length || 0
    };
    
  } catch (error) {
    console.error('❌ Test failed with exception:', error);
    return {
      directInsert: false,
      serviceFunction: false,
      notificationsCount: 0,
      error: String(error)
    };
  }
};

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).testNotificationSystem = testNotificationSystem;
} 