# Notification System Documentation

This document provides an overview of the notification system and explains recent fixes to ensure it works correctly.

## Overview

The notification system is designed to:

1. Create welcome notifications for new users when they sign up
2. Generate notifications when someone views a user's profile
3. Support real-time updates using Supabase Realtime

## Recent Fixes

We've implemented a comprehensive fix to address issues with notifications not being automatically generated for new users and profile views. This fix ensures:

- Automatic generation of welcome notifications for new users
- Reliable creation of profile view notifications
- Proper RLS (Row Level Security) policies for notifications
- Realtime subscription support for instant notifications

## Technical Implementation

The fix addresses several components:

### 1. Database Structure

- Ensures the notifications table exists with the correct structure
- Adds missing columns if needed
- Creates appropriate indexes for performance

### 2. Security Policies

- Sets up permissive RLS policies to ensure notifications can be created by anyone
- Ensures users can only view and update their own notifications

### 3. User Creation Trigger

- Updates the `handle_new_user` trigger function to reliably create welcome notifications
- Adds error handling to prevent user creation failures

### 4. Profile View Notifications

- Creates optimized functions for tracking profile views and creating notifications
- Implements multiple fallback strategies to ensure notification delivery

### 5. Client-Side Logic

- Updates the notification service with a multi-strategy approach to notification creation
- Implements retry logic with exponential backoff
- Provides fallback methods for maximum reliability

## How to Apply the Fix

### Prerequisites

- Supabase project access with service role key
- Database access to run SQL commands

### Running the Fix Script

1. Set environment variables:
   ```bash
   export SUPABASE_URL=https://your-project.supabase.co
   export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

2. Run the fix script:
   ```bash
   ./scripts/fix-notification-system.sh
   ```

3. The script will:
   - Check for the notifications table and create it if missing
   - Update security policies
   - Enable Realtime for notifications
   - Update database functions and triggers
   - Test the system with a sample notification

## Verifying the Fix

After applying the fix, you can verify it's working by:

1. Creating a new user account (should receive a welcome notification)
2. Having someone view your profile (should receive a profile view notification)
3. Checking the notifications page for real-time updates

## Troubleshooting

If notifications still aren't working after applying the fix:

1. Check browser console logs for any errors
2. Verify that Supabase Realtime is enabled for the notifications table
3. Ensure the RLS policies are correctly configured
4. Try running the SQL scripts manually to see detailed error messages

## Additional Resources

- [Supabase Realtime Documentation](https://supabase.com/docs/guides/realtime)
- [PostgreSQL Trigger Documentation](https://www.postgresql.org/docs/current/trigger-definition.html)
- [Row Level Security Documentation](https://supabase.com/docs/guides/auth/row-level-security) 