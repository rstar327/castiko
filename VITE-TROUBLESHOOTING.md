# Vite Troubleshooting Guide

## Common Errors

### "504 (Outdated Optimize Dep)" Error

If you encounter errors like:

```
Failed to load resource: the server responded with a status of 504 (Outdated Optimize Dep)
```

or

```
Uncaught TypeError: Failed to fetch dynamically imported module: http://localhost:8080/src/pages/MyProfile.tsx
```

These are signs that Vite's dependency pre-bundling is out of sync with your codebase.

## Quick Fixes

### Option 1: Use the `dev:fresh` script

We've added a script that clears the Vite cache and forces optimization:

```bash
npm run dev:fresh
```

### Option 2: Use the complete reset script

For more stubborn issues, use the reset script:

```bash
./reset-vite-cache.sh && npm run dev:fresh
```

## Understanding the Problem

These errors happen when:

1. Vite's cached optimized dependencies are out of sync with your actual dependencies
2. The pre-bundling process times out or fails
3. HMR (Hot Module Replacement) can't properly update the modules

## How We Fixed It

1. Added improved configurations to `vite.config.ts`:
   - Increased HMR timeout
   - Added proper module resolution
   - Explicitly included problematic dependencies
   - Added module entry points

2. Created dedicated scripts for clearing caches:
   - `dev:fresh` - Clears .vite folder and forces optimization
   - `clean-start` - More thorough cleanup
   - `reset-vite-cache.sh` - Most comprehensive cleanup

## Tips for Avoiding These Issues

1. When adding new dependencies, restart the dev server with `npm run dev:fresh`
2. Clear your browser cache if you continue to see issues
3. Avoid rapid switching between different project branches without restarting the dev server
4. Update Vite regularly

## Browser Cache Issues

Sometimes the browser caches outdated module versions. Clear your browser cache or use incognito mode if you continue seeing issues after server restarts. 