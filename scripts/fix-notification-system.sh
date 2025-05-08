#!/bin/bash

# Fix notification system script
# This script applies the SQL fix to ensure notifications work correctly

echo "Starting notification system fix..."

# Get the directory of the script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
SQL_FIX_FILE="$ROOT_DIR/sql/fixes/fix_notification_system.sql"

if [ ! -f "$SQL_FIX_FILE" ]; then
  echo "Error: SQL fix file not found at $SQL_FIX_FILE"
  exit 1
fi

# Check if we have the Supabase URL and key
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
  echo "Error: Missing Supabase credentials."
  echo "Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables."
  echo ""
  echo "Example:"
  echo "export SUPABASE_URL=https://your-project.supabase.co"
  echo "export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key"
  exit 1
fi

echo "Applying notification system fix using SQL file: $SQL_FIX_FILE"

# Run the SQL file using Supabase CLI or directly through PSQL if available
if command -v supabase &> /dev/null; then
  echo "Using Supabase CLI..."
  supabase db execute --file "$SQL_FIX_FILE"
elif command -v psql &> /dev/null; then
  echo "Using PSQL..."
  
  # Extract database info from Supabase URL
  DB_HOST=$(echo $SUPABASE_URL | sed -e 's|^https\?://||' -e 's|/.*$||')
  DB_PORT=5432
  DB_NAME="postgres"
  DB_USER="postgres"
  
  # Use PSQL to run the script
  PGPASSWORD="$SUPABASE_SERVICE_ROLE_KEY" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$SQL_FIX_FILE"
else
  echo "Error: Neither Supabase CLI nor PSQL found."
  echo "Please install Supabase CLI or PostgreSQL client tools to run this script."
  exit 1
fi

echo "Notification system fix has been applied successfully."
echo "New users should now automatically get welcome notifications."
echo "Profile view notifications should now work correctly." 