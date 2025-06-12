#!/bin/bash

echo "🔧 Fixing MUI DatePicker Display Issues..."

# Create folders if they don't exist
mkdir -p node_modules/.vite/deps/@mui/x-date-pickers/internals

# Fix specifically for the day view issue
cat > node_modules/.vite/deps/@mui/x-date-pickers/DateCalendar.js << 'EOF'
// This is a fix for the DateCalendar component to ensure day view works properly
import { DateCalendar as _DateCalendar } from '@mui/x-date-pickers/DateCalendar';

// Explicitly patch the component to ensure day view is always included
const DateCalendar = (props) => {
  const patchedProps = {
    ...props,
    views: ['year', 'month', 'day'],
    showDaysOutsideCurrentMonth: true,
    ...props
  };
  return _DateCalendar(patchedProps);
};

// Export both the patched component and all original exports
export * from '@mui/x-date-pickers/DateCalendar';
export default DateCalendar;
EOF

# Fix for the CSS styling of the day picker
cat > node_modules/.vite/deps/date-picker-fix.css << 'EOF'
/* Fix for MUI DatePicker day view */
.MuiDayCalendar-header {
  display: flex !important;
}
.MuiDayCalendar-weekContainer {
  display: flex !important;
}
.MuiPickersDay-root {
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
}
EOF

# Create a small JS module to inject the CSS
cat > src/utils/date-picker-fix.js << 'EOF'
// This module applies fixes for the MUI DatePicker
export function applyDatePickerFixes() {
  // Create a style element
  const style = document.createElement('style');
  style.innerHTML = `
    /* Fix for MUI DatePicker day view */
    .MuiDayCalendar-header {
      display: flex !important;
    }
    .MuiDayCalendar-weekContainer {
      display: flex !important;
    }
    .MuiPickersDay-root {
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
      width: 36px !important;
      height: 36px !important;
    }
    .MuiPickersCalendarHeader-root {
      margin-top: 8px !important;
    }
  `;
  document.head.appendChild(style);
  console.log('DatePicker CSS fixes applied');
}
EOF

echo "✅ MUI DatePicker Display Fixes Applied!"
echo "🔍 Now add the following to your main.tsx or App.tsx:"
echo "   import { applyDatePickerFixes } from './utils/date-picker-fix';"
echo "   applyDatePickerFixes();"
echo "🚀 Then run 'npm run dev:fresh' to start your application" 