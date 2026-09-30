"use client"

import * as React from "react"
import { Calendar as CalendarIcon } from "lucide-react"
import { format } from "date-fns"

import { cn } from "./utils"
import { Button } from "./button"
import { Calendar } from "./calendar"
import { Input } from "./input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover"

interface DateTimePickerProps {
  value?: Date;
  onChange?: (date?: Date) => void;
  className?: string;
}

export function DateTimePicker({ value, onChange, className }: DateTimePickerProps) {
  const isValidDate = value && !isNaN(value.getTime());

  const [date, setDate] = React.useState<Date | undefined>(isValidDate ? value : new Date());
  const [time, setTime] = React.useState<string>(isValidDate ? format(value, "HH:mm") : format(new Date(), "HH:mm"));

  // Sync incoming prop changes to internal state
  React.useEffect(() => {
    const isValidDate = value && !isNaN(value.getTime());
    if (isValidDate) {
      setDate(value);
      setTime(format(value, "HH:mm"));
    } else {
      // Handle external reset or invalid date
      setDate(new Date());
      setTime(format(new Date(), "HH:mm"));
    }
  }, [value]);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    setDate(selectedDate);
    if (selectedDate) {
      const [hours, minutes] = time.split(":").map(Number);
      const newDateTime = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        hours,
        minutes
      );
      onChange?.(newDateTime);
    } else {
      onChange?.(undefined);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    setTime(newTime);
    if (date) {
      const [hours, minutes] = newTime.split(":").map(Number);
      const newDateTime = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        hours,
        minutes
      );
      onChange?.(newDateTime);
    }
  };


  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "justify-start text-left font-normal",
            !isValidDate && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {isValidDate ? format(value, "PPP HH:mm") : <span>Pick a date and time</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleDateSelect}
          initialFocus
          disabled={(date: any) => date < new Date(new Date().setHours(0, 0, 0, 0))}
        />
        <div className="p-2 border-t border-border">
          <Input
            type="time"
            value={time}
            onChange={handleTimeChange}
            step="60"
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}