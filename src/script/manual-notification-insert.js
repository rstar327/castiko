// Manual Notification Insert
// This script can be manually run in the browser console to test notification creation
// Run this from the ViewPublicProfile page when open in your browser

// Usage: 
// 1. Copy this entire script
// 2. Open the browser console (F12 or Cmd+Option+I)
// 3. Paste and run the script
// 4. Call the inserted function: createTestNotification()

async function createTestNotification() {
  // Get the current profile ID from the URL
  const urlPath = window.location.pathname;
  const match = urlPath.match(/\/actor\/([^\/]+)/);
  
  if (!match) {
    console.error("❌ Not on a profile page - can't extract profile ID");
    return;
  }
  
  const profileId = match[1];
  console.log("📝 Attempting to create notification for profile ID:", profileId);
  
  try {
    // Get supabase instance from window
    const supabase = window.supabase || window._supabase;
    
    if (!supabase) {
      console.error("❌ Supabase not found in window - make sure you're on a Castiko page");
      return;
    }
    
    console.log("🔍 Found Supabase in window, attempting direct insert");
    
    // Basic direct insert with minimal fields
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: profileId,
        title: 'Profile View',
        message: 'Manual test notification'
      });
      
    if (error) {
      console.error("❌ Insert failed:", error);
      
      console.log("🔄 Trying RPC function instead");
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('force_insert_notification', {
          user_id_param: profileId,
          message_param: 'Manual test via RPC'
        });
        
      if (rpcError) {
        console.error("❌ RPC function failed:", rpcError);
        return false;
      } else {
        console.log("✅ Success with RPC function:", rpcData);
        return true;
      }
    }
    
    console.log("✅ Success with direct insert:", data);
    return true;
  } catch (err) {
    console.error("❌ Error creating notification:", err);
    return false;
  }
}

// Also expose a function to check if notifications exist in the database
async function checkNotifications() {
  try {
    // Get supabase instance from window
    const supabase = window.supabase || window._supabase;
    
    if (!supabase) {
      console.error("❌ Supabase not found in window - make sure you're on a Castiko page");
      return;
    }
    
    console.log("🔍 Checking for existing notifications...");
    
    // Query notifications table
    const { data, error, count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact' });
      
    if (error) {
      console.error("❌ Query failed:", error);
      return;
    }
    
    console.log(`✅ Found ${count || 0} notifications:`, data);
    
    if (count === 0) {
      console.log("💡 No notifications found. Try running createTestNotification() to create one.");
    }
    
    return data;
  } catch (err) {
    console.error("❌ Error checking notifications:", err);
  }
}

// Auto-run the check function
checkNotifications().then(() => {
  console.log("🔔 Ready to test notifications!");
  console.log("📢 Run createTestNotification() to create a test notification");
});

// Expose the functions to the global scope
window.createTestNotification = createTestNotification;
window.checkNotifications = checkNotifications;

console.log("🔔 Notification test script loaded!");
console.log("📢 Run createTestNotification() to create a test notification");
console.log("🔍 Run checkNotifications() to check existing notifications"); 