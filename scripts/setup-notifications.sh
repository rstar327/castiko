#!/bin/bash

echo "🚀 Setting up notification system for profile views..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if environment variables are set
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo -e "${RED}❌ Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables must be set${NC}"
    echo "Please set them in your .env file or export them:"
    echo "export SUPABASE_URL=https://your-project.supabase.co"
    echo "export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key"
    exit 1
fi

echo -e "${YELLOW}📊 Using Supabase URL: $SUPABASE_URL${NC}"

# Function to execute SQL with error handling
execute_sql() {
    local sql_file=$1
    local description=$2
    
    echo -e "${YELLOW}⚡ $description${NC}"
    
    if [ ! -f "$sql_file" ]; then
        echo -e "${RED}❌ SQL file not found: $sql_file${NC}"
        return 1
    fi
    
    # Use curl to execute SQL via Supabase REST API
    response=$(curl -s -w "\n%{http_code}" \
        -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
        -H "Content-Type: application/json" \
        -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
        -d "{\"query\": $(cat "$sql_file" | jq -Rs .)}" \
        "$SUPABASE_URL/rest/v1/rpc/sql")
    
    http_code=$(echo "$response" | tail -n1)
    response_body=$(echo "$response" | head -n -1)
    
    if [ "$http_code" -eq 200 ]; then
        echo -e "${GREEN}✅ $description completed successfully${NC}"
        return 0
    else
        echo -e "${RED}❌ $description failed (HTTP $http_code)${NC}"
        echo "Response: $response_body"
        return 1
    fi
}

# Create a simple SQL script for testing
cat > /tmp/test_notifications.sql << 'EOF'
-- Test notification system setup
DO $$
DECLARE
    test_user_id UUID;
    notification_count INTEGER;
BEGIN
    -- Check if notifications table exists
    IF NOT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications'
    ) THEN
        RAISE EXCEPTION 'Notifications table does not exist';
    END IF;
    
    -- Get a test user
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NULL THEN
        -- Try profiles table instead
        SELECT id INTO test_user_id FROM profiles LIMIT 1;
    END IF;
    
    IF test_user_id IS NOT NULL THEN
        -- Test inserting a notification
        INSERT INTO notifications (user_id, title, message) 
        VALUES (test_user_id, 'System Test', 'Notification system is working');
        
        -- Count notifications for this user
        SELECT COUNT(*) INTO notification_count 
        FROM notifications 
        WHERE user_id = test_user_id;
        
        RAISE NOTICE 'Test completed successfully. User % has % notifications', test_user_id, notification_count;
    ELSE
        RAISE WARNING 'No test user found - please create a user account first';
    END IF;
END $$;
EOF

echo -e "${YELLOW}🔧 Step 1: Setting up database schema and policies${NC}"
if execute_sql "sql/fixes/finalize_notification_system.sql" "Database schema setup"; then
    echo -e "${GREEN}✅ Database schema configured${NC}"
else
    echo -e "${RED}❌ Database schema setup failed${NC}"
    exit 1
fi

echo -e "${YELLOW}🔧 Step 2: Testing notification system${NC}"
if execute_sql "/tmp/test_notifications.sql" "Notification system test"; then
    echo -e "${GREEN}✅ Notification system test passed${NC}"
else
    echo -e "${YELLOW}⚠️ Notification system test had issues, but continuing...${NC}"
fi

# Clean up temp file
rm -f /tmp/test_notifications.sql

echo -e "${GREEN}🎉 Notification system setup completed!${NC}"
echo ""
echo -e "${YELLOW}📋 Next steps:${NC}"
echo "1. Start your development server: npm run dev"
echo "2. Visit a public profile URL to test notifications"
echo "3. Check the notifications page to see real-time updates"
echo "4. Use browser console to run: testNotificationSystem('user-id-here')"
echo ""
echo -e "${GREEN}✨ Your notification system should now be working!${NC}" 