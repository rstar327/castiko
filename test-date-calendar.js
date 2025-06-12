// Test script for date calendar component
// Run this in browser console to test the component

(function testDateCalendarComponent() {
  console.log("=== Testing DateCalendar Component ===");
  
  // Check if Calendar component exists
  const calendarComponent = typeof Calendar !== 'undefined' ? Calendar : null;
  console.log("Calendar component exists:", !!calendarComponent);
  
  // Test date conversion
  try {
    const testDate = "2023-05-15";
    const dayjsDate = dayjs(testDate);
    const formattedBack = dayjsDate.format('YYYY-MM-DD');
    
    console.log("Date conversion test:");
    console.log("  Original:", testDate);
    console.log("  Converted to dayjs:", dayjsDate);
    console.log("  Formatted back:", formattedBack);
    console.log("  Match:", testDate === formattedBack);
  } catch (error) {
    console.error("Date conversion test failed:", error);
  }
  
  // Test form value extraction
  // Run this when a form with date_of_birth is visible
  try {
    // Check if form is available (assumes form is using react-hook-form)
    const form = document.querySelector('form');
    if (form) {
      console.log("Form found, checking date field...");
      
      // Find date of birth field
      const dateField = document.querySelector('[name="date_of_birth"]');
      console.log("Date field exists:", !!dateField);
      
      if (dateField) {
        console.log("Date field value:", dateField.value);
      }
    }
  } catch (error) {
    console.error("Form test failed:", error);
  }
  
  console.log("=== Test Complete ===");
})(); 