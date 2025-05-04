import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

// Define extended DropdownProps interface to add missing properties
interface DropdownProps {
  name?: string;
  className?: string;
  value?: string | number;
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  "aria-label"?: string;
  disabled?: boolean;
  options?: Array<{
    value: string | number;
    label: string;
    disabled?: boolean;
  }>;
}

// Custom component for dropdown navigation to improve readability and layout
function DropdownNavigation(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...other } = props;
  return (
    <div 
      className={cn(
        "flex justify-between items-center w-full gap-2 px-1", 
        className
      )} 
      {...other}
    />
  );
}

// Custom component to hide the default caption label
function CaptionLabel(props: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className="sr-only" {...props} />;
}

// Custom component for Month dropdown to avoid redundant labels
function CustomMonthsDropdown(props: DropdownProps) {
  return (
    <div className="flex items-center">
      <span className="text-sm mr-2 text-slate-600 font-medium">Month:</span>
      <select
        name={props.name}
        className={cn(
          "text-sm px-2 py-1 rounded border border-slate-200 bg-transparent focus:outline-none focus:ring-1 focus:ring-slate-400",
          props.className
        )}
        value={props.value}
        onChange={props.onChange}
        aria-label={props["aria-label"]}
        disabled={props.disabled}
      >
        {props.options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label.split(' ')[0]} {/* Only use first word (month name) */}
          </option>
        ))}
      </select>
    </div>
  );
}

// Custom component for Year dropdown to avoid redundant labels
function CustomYearsDropdown(props: DropdownProps) {
  return (
    <div className="flex items-center">
      <span className="text-sm mr-2 text-slate-600 font-medium">Year:</span>
      <select
        name={props.name}
        className={cn(
          "text-sm px-2 py-1 rounded border border-slate-200 bg-transparent focus:outline-none focus:ring-1 focus:ring-slate-400",
          props.className
        )}
        value={props.value}
        onChange={props.onChange}
        aria-label={props["aria-label"]}
        disabled={props.disabled}
      >
        {props.options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label.split(' ')[0]} {/* Only use first word (year) */}
          </option>
        ))}
      </select>
    </div>
  );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center",
        caption_label: "sr-only", // Hide the default caption label
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse space-y-1",
        head_row: "flex",
        head_cell:
          "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
        row: "flex w-full mt-2",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
        ),
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "bg-accent text-accent-foreground",
        day_outside:
          "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
        day_disabled: "text-muted-foreground opacity-50",
        day_range_middle:
          "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        dropdown_month: "w-full flex justify-between flex-row",
        dropdown: "p-1 w-24 text-sm",
        ...classNames,
      }}
      components={{
        IconLeft: ({ ..._props }) => <ChevronLeft className="h-4 w-4" />,
        IconRight: ({ ..._props }) => <ChevronRight className="h-4 w-4" />,
        CaptionLabel, // Use custom caption label to hide default text
        Dropdown: CustomMonthsDropdown, // Use standard component name with our custom implementation
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
