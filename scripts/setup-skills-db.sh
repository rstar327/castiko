#!/bin/bash

# Script to set up the skills database tables and seed data
# This script should be run from the project root directory

# Colors for better output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Setting up skills database tables and seed data...${NC}"

# Check if SUPABASE_URL and SUPABASE_KEY are set
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ]; then
  echo -e "${RED}Error: Supabase credentials not found.${NC}"
  echo "Please set the SUPABASE_URL and SUPABASE_ANON_KEY environment variables."
  echo "You can get these from your Supabase project settings."
  exit 1
fi

# Create a temporary file to store the merged SQL
TEMP_SQL=$(mktemp)

# Combine migration and seed files
echo "-- Migration and Seed SQL generated $(date)" > $TEMP_SQL
cat db/migrations/create_skills_tables.sql >> $TEMP_SQL
echo -e "\n-- Seed Data\n" >> $TEMP_SQL
cat db/seed_data/skills_seed.sql >> $TEMP_SQL

echo -e "${GREEN}SQL files combined.${NC}"
echo -e "${YELLOW}Executing SQL...${NC}"

# Use curl to execute the SQL via Supabase REST API
curl -X POST \
  -H "apikey: $SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"$(cat $TEMP_SQL | tr -d '\n' | sed 's/"/\\"/g')\"}" \
  "$SUPABASE_URL/rest/v1/rpc/exec_sql"

RESULT=$?

if [ $RESULT -eq 0 ]; then
  echo -e "${GREEN}Skills database setup completed successfully!${NC}"
else
  echo -e "${RED}Error: Failed to execute SQL.${NC}"
  echo "Please check your Supabase credentials and try again."
  echo "Alternatively, you can copy and paste the SQL from db/migrations/create_skills_tables.sql and db/seed_data/skills_seed.sql into the Supabase SQL Editor manually."
fi

# Clean up
rm $TEMP_SQL

echo -e "${YELLOW}Done!${NC}" 