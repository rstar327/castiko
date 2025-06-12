#!/bin/bash

# Script to completely reset Vite cache and fix dependency optimization issues

echo "🧹 Cleaning Vite cache folders..."
rm -rf node_modules/.vite
rm -rf .vite-cache
rm -rf dist

# Check for OS-specific temp dirs that might cache Vite deps
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  echo "🍎 Checking for macOS-specific Vite caches..."
  rm -rf ~/Library/Caches/vite
  rm -rf ~/Library/Application\ Support/vite
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
  # Linux
  echo "🐧 Checking for Linux-specific Vite caches..."
  rm -rf ~/.cache/vite
  rm -rf ~/.config/vite
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
  # Windows with Git Bash or similar
  echo "🪟 Windows detected. Some cache locations may need manual cleaning."
  # Windows caches are in AppData, which might be harder to access via bash
fi

echo "🔄 Clearing browser caches may also help. Consider doing that manually."
echo "✅ Cache cleaning complete! Run 'npm run dev:fresh' to start with a clean slate." 