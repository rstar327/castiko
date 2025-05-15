# Fixing Profile View Notifications

This document explains the changes made to fix the notification system for profile views.

## The Problem

When users view a profile, a notification should be created for the profile owner, showing WHO viewed their profile. However, the notifications were not properly displaying the viewer's name.

The issue was that:
1. The `metadata.viewer_name` field was not being properly set in notifications
2. The notification display logic wasn't handling cases where metadata might be missing

## The Solution

### 1. SQL Setup

We created a SQL script (`sql/fixes/setup_notifications.sql`) that:
- Ensures the notifications table exists with all required fields
- Creates a `metadata` JSONB field if it doesn't exist
- Adds a helper function (`force_insert_notification`) to create properly formatted notifications
- Sets up Row Level Security policies for proper security

### 2. ViewPublicProfile Component

Updated the `createProfileViewNotification` function to:
- Include proper metadata in all notification attempts
- Add multiple fallback strategies for notification creation
- Use an RPC function if direct insertion fails
- Always include the viewer's name in both `message` and `metadata.viewer_name`

### 3. NotificationService

Updated the `sendProfileViewNotification` function to:
- Ensure the `viewer_name` is always included in metadata
- Add more robust fallback strategies
- Better handle cases where metadata might be missing

### 4. NotificationsPage Component

Updated the `formatNotificationMessage` function to:
- First try to use `metadata.viewer_name` if available
- Fall back to parsing the message if metadata is missing
- Provide a generic "Someone viewed your profile" as a last resort

## How to Apply These Changes

1. First, run the SQL setup script in your Supabase project:
   ```
   Copy the content of sql/fixes/setup_notifications.sql and run it in the Supabase SQL Editor
   ```

2. The JavaScript/TypeScript changes have already been applied to:
   - src/pages/ViewPublicProfile.tsx
   - src/services/notificationService.ts
   - src/pages/NotificationsPage.tsx

3. Test the functionality by:
   - Opening someone else's profile while logged in
   - Checking the notifications for the profile owner

## Testing

When someone views a profile, the notification should now correctly show:
- "[Viewer Name] viewed your profile"

This is achieved by:
1. Storing the viewer's name in both the notification message and the metadata
2. Having multiple fallback strategies to ensure notifications work even if some insertion methods fail
3. Robust display logic that can handle both new and legacy notification formats 