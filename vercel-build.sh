#!/bin/bash

# Exit on error
set -e

# Install dependencies
npm install

# Build the application
npm run build

# Make sure the dist directory exists
if [ ! -d "dist" ]; then
  echo "Build failed: dist directory not created"
  exit 1
fi

# Check if index.html exists in dist
if [ ! -f "dist/index.html" ]; then
  echo "Build failed: index.html not found in dist"
  exit 1
fi

echo "Build completed successfully" 