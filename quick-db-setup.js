// Quick Database Setup Script
// Run this in your browser console to set up the notifications table

const quickDatabaseSetup = async () => {
  console.log('🚀 Starting quick database setup...');
  
  try {
    // Get the supabase instance from the page
    const supabaseClient = window.supabase || supabase;
    
    if (!supabaseClient) {
      console.error('❌ Supabase client not found. Make sure you are on a page with Supabase loaded.');
      return false;
    }
    
    console.log('✅ Supabase client found');
    
    // Step 1: Test connection
    console.log('📡 Testing connection...');
    const { data: authData, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError) {
      console.error('❌ Connection test failed:', authError);
      return false;
    }
    
    console.log('✅ Connection successful. User:', authData.user?.id || 'Anonymous');
    
    // Step 2: Test table access
    console.log('🔍 Testing notifications table access...');
    const { data: tableData, error: tableError, count } = await supabaseClient
      .from('notifications')
      .select('*', { count: 'exact', head: true });
    
    if (tableError) {
      console.error('❌ Table access failed:', tableError);
      console.log('💡 This means the notifications table might not exist or RLS policies are blocking access.');
      return false;
    }
    
    console.log(`✅ Table accessible. Current row count: ${count}`);
    
    // Step 3: Test insertion
    if (authData.user?.id) {
      console.log('📝 Testing notification insertion...');
      
      const { data: insertData, error: insertError } = await supabaseClient
        .from('notifications')
        .insert({
          user_id: authData.user.id,
          title: 'Setup Test',
          message: 'Database setup test notification',
          type: 'info'
        })
        .select()
        .single();
      
      if (insertError) {
        console.error('❌ Insertion failed:', insertError);
        console.log('💡 This means RLS policies are blocking inserts. You need to run the SQL setup script.');
        return false;
      }
      
      console.log('✅ Insertion successful:', insertData);
      console.log('🎉 Database setup appears to be working!');
      return true;
    } else {
      console.log('ℹ️ No authenticated user for insertion test, but table access is working.');
      return true;
    }
    
  } catch (error) {
    console.error('❌ Setup failed with exception:', error);
    return false;
  }
};

// Make it available globally
if (typeof window !== 'undefined') {
  window.quickDatabaseSetup = quickDatabaseSetup;
}

console.log('💡 Quick Database Setup Script Loaded');
console.log('💡 Run quickDatabaseSetup() to test your database setup');

// Auto-run if not in a module context
if (typeof module === 'undefined') {
  quickDatabaseSetup();
} 