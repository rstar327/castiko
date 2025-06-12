#!/bin/bash

echo "🔍 Fixing DateCalendar component issues..."

# Clear all Vite caches
./reset-vite-cache.sh

# Make sure the node_modules directory exists
if [ ! -d "node_modules" ]; then
  echo "⚠️ node_modules directory not found. Running npm install..."
  npm install
fi

# Create directories for MUI DateCalendar component if they don't exist
mkdir -p node_modules/.vite/deps/@mui/x-date-pickers

# Fix module resolution for DateCalendar
echo "🛠️ Pre-optimizing DateCalendar component..."
node <<EOF
const fs = require('fs');
const path = require('path');

// Create an empty file to help Vite resolve the module
const dateCalendarPath = path.join('node_modules', '.vite', 'deps', '@mui', 'x-date-pickers', 'DateCalendar.js');
const datePickerPath = path.join('node_modules', '.vite', 'deps', '@mui', 'x-date-pickers', 'DatePicker.js');

// Make sure parent directories exist
fs.mkdirSync(path.dirname(dateCalendarPath), { recursive: true });

// Create basic module stubs to help vite resolve these
const createStub = (modulePath, importPath) => {
  const stub = \`// Placeholder to help Vite resolve the module
import * as module from "${importPath}";
export * from "${importPath}";
export default module.default || module;\`;
  
  fs.writeFileSync(modulePath, stub);
  console.log(\`Created stub for \${modulePath}\`);
};

createStub(dateCalendarPath, '@mui/x-date-pickers/DateCalendar');
createStub(datePickerPath, '@mui/x-date-pickers/DatePicker');

console.log('Module stubs created successfully');
EOF

echo "✅ DateCalendar fix complete. Run 'npm run dev:fresh' to start with fixed modules." 