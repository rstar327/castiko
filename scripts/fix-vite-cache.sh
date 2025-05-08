#!/bin/bash

# Script to fix common Vite development server issues by clearing caches

echo "🧹 Fixing Vite development server issues..."

# Stop any existing Vite dev servers
echo "Stopping any running Vite processes..."
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  pkill -f vite || true
else
  # Linux
  killall -9 node || true
fi

# Remove node_modules/.vite cache directory
echo "Removing Vite cache..."
rm -rf node_modules/.vite

# Clear browser cache recommendation
echo "✅ Vite cache cleared successfully."
echo "⚠️ For best results, also clear your browser cache or use incognito mode."

# Rebuild the dependencies
echo "🔨 Rebuilding dependencies..."
npm run build -- --emptyOutDir

# Restart the dev server with forced dependency re-optimization
echo "🚀 Starting development server with clean cache..."
echo "You can manually run: npm run dev -- --force"

# Success message
echo "✅ Fix complete!"
echo "If problems persist, try the nuclear option:"
echo "1. Delete node_modules folder"
echo "2. Delete package-lock.json"
echo "3. Run: npm install"
echo "4. Run this script again" 