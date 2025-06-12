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
