import * as React from 'react';
import dayjs from 'dayjs';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';

interface DateCalendarProps {
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (date: string | null) => void;
  className?: string;
  views?: Array<'year' | 'month' | 'day'>;
  openTo?: 'year' | 'month' | 'day';
}

export function Calendar({
  defaultValue,
  value,
  onChange,
  className,
  views = ['year', 'month', 'day'],
  openTo = 'day',
}: DateCalendarProps) {
  // Convert string date to dayjs object for controlled component
  const dayjsValue = value ? dayjs(value) : undefined;
  const dayjsDefaultValue = defaultValue ? dayjs(defaultValue) : undefined;

  // Handle change and convert dayjs back to string format
  const handleDateChange = (date: any | null) => {
    if (onChange) {
      onChange(date ? date.format('YYYY-MM-DD') : null);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className={className}>
        <DateCalendar
          defaultValue={dayjsDefaultValue}
          value={dayjsValue}
          onChange={handleDateChange}
          views={views}
          openTo={openTo}
          sx={{
            borderRadius: '8px',
            '& .MuiButtonBase-root': {
              borderRadius: '4px',
            },
          }}
        />
      </div>
    </LocalizationProvider>
  );
}

Calendar.displayName = "Calendar";

export default Calendar; 