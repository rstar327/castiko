// API endpoint to track profile views and generate notifications
import { supabase } from '@/integrations/supabase/client';

// This is a server-side API handler to track profile views
// It will be used as a fallback if the client-side methods fail
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { profileId, viewerId, viewerName } = req.body;

    // Validate required data
    if (!profileId) {
      return res.status(400).json({ error: 'Missing profile ID' });
    }

    const finalViewerName = viewerName || 'Someone';

    // Direct insert approach with minimal fields
    const { data, error } = await supabase
      .from('notifications')
      .insert([
        {
          user_id: profileId,
          title: 'Profile View',
          message: `${finalViewerName} viewed your profile`
        }
      ]);

    if (error) {
      console.error('API Error creating notification:', error);
      return res.status(500).json({ error: error.message });
    }

    // Return success response
    return res.status(200).json({ 
      success: true, 
      message: 'Profile view notification created' 
    });
  } catch (err) {
    console.error('API Exception:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 