#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Create the env-config.js content with environment variables
const envConfigContent = `
// This file is auto-generated - DO NOT EDIT
window.ENV_CONFIG = {
  SUPABASE_URL: "${process.env.VITE_SUPABASE_URL || ''}",
  SUPABASE_ANON_KEY: "${process.env.VITE_SUPABASE_ANON_KEY || ''}",
};
`;

// Determine the public directory
const publicDir = path.resolve(process.cwd(), 'public');

// Ensure the public directory exists
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Write the config file
const outputPath = path.resolve(publicDir, 'env-config.js');
fs.writeFileSync(outputPath, envConfigContent);

console.log(`Environment config written to ${outputPath}`); 