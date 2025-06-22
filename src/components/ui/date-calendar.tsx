import * as React from 'react';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';

// Define Dayjs type locally to avoid import issues
type Dayjs = ReturnType<typeof dayjs>;

interface DateCalendarProps {
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (date: string | null) => void;
  className?: string;
  views?: Array<'year' | 'month' | 'day'>;
  openTo?: 'year' | 'month' | 'day';
}

export function DateCalendarComponent({
  defaultValue,
  value,
  onChange,
  className,
  views = ['year', 'month', 'day'],
  openTo = 'day',
}: DateCalendarProps) {
  // Helper function to safely parse date
  const safeParseDayjs = (dateValue: string | null): Dayjs | null => {
    if (!dateValue || typeof dateValue !== 'string') return null;
    
    try {
      const parsed = dayjs(dateValue);
      return parsed.isValid() ? parsed : null;
    } catch (error) {
      console.error('Error parsing date:', dateValue, error);
      return null;
    }
  };

  // Use state to manage the value internally and prevent uncontrolled to controlled warnings
  const [internalValue, setInternalValue] = React.useState<Dayjs | null>(
    safeParseDayjs(value || null) || safeParseDayjs(defaultValue || null)
  );

  // Update internal value when props change
  React.useEffect(() => {
    if (value) {
      const parsedValue = safeParseDayjs(value);
      setInternalValue(parsedValue);
    } else if (value === null || value === '') {
      setInternalValue(null);
    }
  }, [value]);

  // Handle change and convert dayjs back to string format with proper error handling
  const handleDateChange = (date: Dayjs | null) => {
    setInternalValue(date);
    
    if (onChange) {
      try {
        // Format as YYYY-MM-DD to ensure consistent database storage
        const formattedDate = date && date.isValid() ? date.format('YYYY-MM-DD') : null;
        console.log("Calendar component - selected date:", formattedDate);
        
        // Extra validation to ensure date is in correct format
        if (formattedDate && !/^\d{4}-\d{2}-\d{2}$/.test(formattedDate)) {
          console.error("Invalid date format generated:", formattedDate);
          onChange(null);
          return;
        }
        
        onChange(formattedDate);
      } catch (error) {
        console.error("Error formatting date:", error);
        // If there's an error, pass null to avoid inconsistent state
        onChange(null);
      }
    }
  };

  // Ensure value is displayed correctly in the calendar
  React.useEffect(() => {
    // Log the current values for debugging
    console.log('Calendar component values:', {
      value,
      defaultValue,
      internalValue: internalValue ? internalValue.format('YYYY-MM-DD') : null
    });
  }, [value, defaultValue, internalValue]);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className={className}>
        <DateCalendar
          value={internalValue}
          onChange={handleDateChange}
          views={views}
          openTo={openTo}
          showDaysOutsideCurrentMonth
          disableFuture
          sx={{
            width: '100%',
            height: 'auto',
            '& .MuiDayCalendar-header': { 
              display: 'flex' 
            },
            '& .MuiDayCalendar-weekContainer': { 
              display: 'flex' 
            },
            '& .MuiPickersDay-root': {
              fontSize: '0.875rem',
              margin: '1px',
              height: '36px',
              width: '36px',
            },
            // Fix for day numbers not showing
            '& .MuiPickersDay-dayWithMargin': {
              display: 'flex !important',
              justifyContent: 'center !important',
              alignItems: 'center !important',
            },
            // Fix for month selection
            '& .MuiMonthCalendar-root': {
              width: '100% !important'
            }
          }}
        />
      </div>
    </LocalizationProvider>
  );
}

DateCalendarComponent.displayName = "DateCalendarComponent";

export default DateCalendarComponent; 