import * as React from 'react';
import dayjs from 'dayjs';
import { DemoContainer, DemoItem } from '@mui/x-date-pickers/internals/demo';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export default function CalendarDemo() {
  const navigate = useNavigate();

  return (
    <div className="container max-w-5xl mx-auto py-8">
      <div className="flex items-center mb-4">
        <Button 
          onClick={() => navigate(-1)} 
          variant="ghost" 
          className="text-muted-foreground hover:text-foreground"
          size="sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Back
        </Button>
      </div>
      
      <Card className="shadow-md mb-6">
        <CardHeader>
          <CardTitle>Calendar Demos</CardTitle>
          <CardDescription>Showing different calendar view configurations</CardDescription>
        </CardHeader>
        <CardContent>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DemoContainer components={['DateCalendar', 'DateCalendar', 'DateCalendar']}>
              <DemoItem label={'"year", "month" and "day"'}>
                <DateCalendar
                  defaultValue={dayjs('2022-04-17')}
                  views={['year', 'month', 'day']}
                />
              </DemoItem>
              <DemoItem label={'"day"'}>
                <DateCalendar views={['day']} />
              </DemoItem>
              <DemoItem label={'"month" and "year"'}>
                <DateCalendar
                  defaultValue={dayjs('2022-04-17')}
                  views={['month', 'year']}
                  openTo="month"
                />
              </DemoItem>
            </DemoContainer>
          </LocalizationProvider>
        </CardContent>
      </Card>
    </div>
  );
} 