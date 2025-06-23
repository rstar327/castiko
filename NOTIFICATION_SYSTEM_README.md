# 🔔 Notification System for Profile Views

## Overview

This system automatically sends real-time notifications to users when someone views their public profile. The notifications appear instantly and can be viewed on the notifications page.

## ✨ Features

- **Real-time notifications** when someone views your profile
- **Works for both authenticated and anonymous viewers**
- **Automatic viewer name detection** (for logged-in users)
- **Fallback mechanisms** to ensure notifications are delivered
- **Real-time updates** using Supabase Realtime

## 🚀 How It Works

### 1. Profile View Detection
When someone visits a public profile URL (e.g., `/profile/username` or `/u/username`), the system:
- Detects the profile view
- Identifies the viewer (if logged in) or marks as "Someone" (if anonymous)
- Creates a notification for the profile owner

### 2. Notification Creation
The system uses multiple strategies to ensure notifications are created:
1. **Primary**: Uses the `triggerProfileViewNotification` service function
2. **Fallback**: Direct database insertion with minimal data
3. **Error handling**: Comprehensive logging for debugging

### 3. Real-time Delivery
- Notifications appear instantly using Supabase Realtime
- The notifications page subscribes to real-time updates
- Toast notifications show for new profile views

## 🛠️ Setup Instructions

### Prerequisites
- Supabase project with the notifications table
- Environment variables set for your Supabase project

### Database Setup
1. Run the setup script:
   ```bash
   ./scripts/setup-notifications.sh
   ```

2. Or manually execute the SQL:
   ```bash
   # Set your environment variables first
   export SUPABASE_URL=https://your-project.supabase.co
   export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   
   # Then run the setup
   ./scripts/setup-notifications.sh
   ```

## 🧪 Testing the System

### Method 1: Browser Console
Open your browser console and run:
```javascript
// Replace 'user-id-here' with an actual user ID
testNotificationSystem('user-id-here', 'Test Viewer');
```

### Method 2: Profile Visits
1. Create a user account
2. Make your profile public
3. Visit your profile URL in an incognito window
4. Check the notifications page for new notifications

### Method 3: Manual Testing
Visit different profile URLs while logged in and logged out to test both scenarios.

## 📊 Monitoring and Debugging

### Browser Console Logs
The system provides detailed console logs:
- `✅` Success messages
- `❌` Error messages  
- `⚡` Real-time events
- `🧪` Test results

### Database Queries
You can check notifications directly in Supabase:
```sql
-- View recent notifications
SELECT * FROM notifications 
ORDER BY created_at DESC 
LIMIT 10;

-- Count notifications by user
SELECT user_id, COUNT(*) as notification_count 
FROM notifications 
GROUP BY user_id;
```

## 🔧 Configuration

### Environment Variables
```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Notification Types
- **Profile View**: When someone views your profile
- **Welcome**: When you first sign up (handled separately)

## 🔍 How to Use

### For Users
1. **Set up your profile**: Make sure your profile is public
2. **Share your profile URL**: Use the format `/u/your-username`
3. **Check notifications**: Visit `/notifications` to see who viewed your profile
4. **Real-time updates**: Notifications appear instantly without page refresh

### For Developers
1. **Import the service**: `import { triggerProfileViewNotification } from '@/services/notificationService'`
2. **Call the function**: `await triggerProfileViewNotification(profileId, viewerName)`
3. **Handle errors**: The function returns `null` on failure, success object on success
4. **Test thoroughly**: Use the provided test utilities

## 🐛 Troubleshooting

### Common Issues

1. **Notifications not appearing**
   - Check browser console for errors
   - Verify Supabase connection
   - Run the test function to diagnose

2. **Real-time not working**
   - Ensure Realtime is enabled in Supabase
   - Check the publication includes the notifications table
   - Verify the subscription is active

3. **Database errors**
   - Check RLS policies are correctly set
   - Verify the table structure matches expectations
   - Run the setup script again

### Debug Steps
1. Open browser console
2. Run `testNotificationSystem('user-id')`
3. Check the console output for specific errors
4. Verify database permissions in Supabase dashboard

## 📈 Performance Notes

- Notifications are created asynchronously to avoid blocking the UI
- Failed notifications don't crash the application
- Multiple fallback strategies ensure high reliability
- Real-time subscriptions are cleaned up automatically

## 🔒 Security

- Anonymous users can create notifications (by design)
- Users can only view their own notifications
- RLS policies prevent unauthorized access
- Profile owners cannot create notifications for viewing their own profile

## 📝 File Structure

```
src/
├── pages/
│   ├── ViewPublicProfile.tsx     # Profile view detection
│   └── NotificationsPage.tsx     # Real-time notifications display
├── services/
│   └── notificationService.ts    # Notification creation logic
└── utils/
    └── testNotification.ts       # Testing utilities

scripts/
└── setup-notifications.sh       # Database setup script

sql/fixes/
└── finalize_notification_system.sql  # Database schema
```

## 🎯 Next Steps

After setting up the system:
1. Test with different user scenarios
2. Monitor real-time performance
3. Customize notification messages if needed
4. Add additional notification types as required

---

**Need help?** Check the console logs first, then run the test utilities to identify specific issues. 