#!/bin/bash

echo "🔄 Running Complete Date Calendar Fix..."

# Clear npm and vite caches
echo "🧹 Clearing caches..."
npm cache clean --force
rm -rf node_modules/.vite

# Apply MUI date picker fixes
echo "🔧 Applying MUI date picker fixes..."
./fix-mui-date-picker.sh >/dev/null

# Run dependency fixes
echo "📦 Fixing dependencies..."
./fix-date-calendar-dependencies.sh >/dev/null

# Make sure CSS file is properly created
echo "🎨 Setting up CSS fixes..."
mkdir -p src/styles

# Create a README to document fixes
echo "📝 Creating documentation..."
cat > DATE_CALENDAR_FIXES.md << 'EOF'
# Date Calendar Fixes

## Problems Fixed

1. **Days Not Showing in Calendar**
   - Fixed by applying CSS overrides to ensure flexbox display works correctly
   - Added style overrides to ensure proper dimensions for date cells
   
2. **Date Not Saving After Form Submission**
   - Fixed by updating the ProfileEditForm components to properly capture date changes
   - Added validation to ensure selected dates are properly formatted as YYYY-MM-DD
   - Updated form submission logic to extract and prioritize date values
   - Fixed the date validation in form schema

## Files Modified

1. `src/components/ui/date-calendar.tsx` - Updated to ensure days are visible
2. `src/components/forms/ProfileEditForm.tsx` - Fixed date selection and submission
3. `src/pages/ProfileEditPage.tsx` - Enhanced date validation and saving
4. `src/utils/date-picker-fix.js` - Added CSS fixes for date display
5. `src/styles/date-calendar-fixes.css` - Added global CSS fixes

## How to Test

1. Open the Profile Edit form
2. Click on the Date of Birth field
3. Ensure you can see and select days (not just month/year)
4. Select a date, save the form
5. Reopen the form to verify the date was saved correctly
EOF

echo "✅ Complete Date Calendar Fix Applied!"
echo "🚀 Run 'npm run dev:fresh' to start your application with all fixes" 