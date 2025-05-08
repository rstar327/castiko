// Most direct possible API endpoint for notifications
// This is a last resort fallback method

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with direct credentials
// These should be available in the environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
  // Only handle POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { profileId, viewerName = 'Someone' } = req.body;

    // Validate required parameters
    if (!profileId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    console.log('API MANUAL NOTIFICATION: Inserting notification for profile:', profileId);

    // Execute the simplest possible query
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: profileId,
        title: 'Profile View',
        message: `${viewerName} viewed your profile`
      })
      .select();

    if (error) {
      console.error('API error inserting notification:', error);
      
      // Try direct SQL as final fallback if possible
      try {
        await supabase.rpc('force_insert_notification', {
          user_id_param: profileId,
          message_param: `${viewerName} viewed your profile`
        });
        
        return res.status(200).json({
          success: true,
          message: 'Notification created via RPC fallback'
        });
      } catch (rpcError) {
        console.error('RPC fallback failed:', rpcError);
        return res.status(500).json({ message: error.message });
      }
    }

    return res.status(200).json({
      success: true,
      data: data,
      message: 'Notification created successfully'
    });
  } catch (err) {
    console.error('Manual notification error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
} 