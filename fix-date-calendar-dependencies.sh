#!/bin/bash

echo "🔧 Fixing Date Calendar Dependencies..."

# Remove node_modules/.vite cache
rm -rf node_modules/.vite/deps/@mui

# Create directories for MUI DateCalendar component
mkdir -p node_modules/.vite/deps/@mui/x-date-pickers

# Create stub modules to help Vite resolve the module
cat > node_modules/.vite/deps/@mui/x-date-pickers/DateCalendar.js << 'EOF'
// Pre-optimized module for Vite
import * as module from '@mui/x-date-pickers/DateCalendar';
export * from '@mui/x-date-pickers/DateCalendar';
export default module.DateCalendar;
EOF

cat > node_modules/.vite/deps/@mui/x-date-pickers/DatePicker.js << 'EOF'
// Pre-optimized module for Vite
import * as module from '@mui/x-date-pickers/DatePicker';
export * from '@mui/x-date-pickers/DatePicker';
export default module.DatePicker;
EOF

cat > node_modules/.vite/deps/@mui/x-date-pickers/internals/demo.js << 'EOF'
// Pre-optimized module for Vite
import * as module from '@mui/x-date-pickers/internals/demo';
export * from '@mui/x-date-pickers/internals/demo';
export const DemoContainer = module.DemoContainer;
export const DemoItem = module.DemoItem;
EOF

echo "✅ Date Calendar Dependencies Fixed!"
echo "🚀 Now run 'npm run dev:fresh' to start your application" 