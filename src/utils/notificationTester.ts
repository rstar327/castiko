import { supabase } from "@/integrations/supabase/client";

/**
 * Utility function to manually test the notification system
 * This function bypasses RLS policies by using the client directly
 */
export async function testSendNotification(profileId: string) {
  try {
    console.log("Testing notification system for profile:", profileId);
    
    const notification = {
      user_id: profileId,
      title: 'Profile View',
      message: 'Test Viewer viewed your profile',
      type: 'info',
      read: false,
      metadata: {
        viewer_id: 'test-viewer',
        viewer_name: 'Test Viewer',
        timestamp: new Date().toISOString(),
      }
    };
    
    // Directly send notification to Supabase
    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single();
      
    if (error) {
      console.error("Error sending test notification:", error);
      return { success: false, error: error.message };
    }
    
    console.log("Test notification sent successfully:", data);
    return { success: true, data };
  } catch (err) {
    console.error("Exception during test notification:", err);
    return { success: false, error: String(err) };
  }
}

// Function to diagnose notification system by checking various components
export async function diagnoseNotificationSystem(userId: string) {
  try {
    console.log("Diagnosing notification system for user:", userId);
    const results: Record<string, any> = {};
    
    // Test 1: Check if notifications table exists and is accessible
    console.log("Test 1: Checking notifications table access...");
    const { data: tableCheck, error: tableError } = await supabase
      .from('notifications')
      .select('count(*)', { count: 'exact', head: true });
      
    results.tableAccessible = !tableError;
    results.tableError = tableError ? tableError.message : null;
    
    // Test 2: Check if any notifications exist for this user
    console.log("Test 2: Checking existing notifications...");
    const { data: existingNotifications, error: fetchError } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
      
    results.canFetchNotifications = !fetchError;
    results.fetchError = fetchError ? fetchError.message : null;
    results.existingNotificationCount = existingNotifications?.length || 0;
    
    // Test 3: Test sending a notification
    console.log("Test 3: Testing notification creation...");
    const testResult = await testSendNotification(userId);
    results.testSendSuccess = testResult.success;
    results.testSendError = testResult.error;
    
    // Test 4: Check RLS policies
    console.log("Test 4: Checking RLS policies...");
    const { data: policiesCheck, error: policiesError } = await supabase
      .rpc('check_rls_policies', { table_name: 'notifications' })
      .single();
      
    results.rlsPoliciesCheck = !policiesError && !!policiesCheck;
    results.rlsPoliciesError = policiesError ? policiesError.message : null;
    
    console.log("Notification system diagnosis complete:", results);
    return results;
  } catch (err) {
    console.error("Error during notification system diagnosis:", err);
    return { 
      success: false, 
      error: String(err) 
    };
  }
} 