"use client";

import * as React from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Button } from "./button";
import { cn } from "./utils";

interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  selected: string[];
  onSelectionChange: (selected: string[]) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
}

export function MultiSelect({
  options,
  selected,
  onSelectionChange,
  placeholder = "Select options...",
  className,
  disabled,
  triggerClassName,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);

  const handleToggle = (value: string) => {
    if (selected.includes(value)) {
      onSelectionChange(selected.filter((item) => item !== value));
    } else {
      onSelectionChange([...selected, value]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectionChange([]);
  };

  const selectedLabels = selected
    .map((val) => options.find((opt) => opt.value === val)?.label)
    .filter(Boolean);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between border-input bg-input-background px-3 py-2 text-sm font-normal",
            "hover:bg-accent hover:text-accent-foreground",
            triggerClassName
          )}
          disabled={disabled}
        >
          <span className="truncate">
            {selected.length === 0
              ? placeholder
              : selected.length === 1
              ? selectedLabels[0]
              : `${selected.length} selected`}
          </span>
          <div className="flex items-center gap-1 opacity-50">
            {selected.length > 0 && (
              <X
                className="h-4 w-4 shrink-0 hover:opacity-100 mr-1"
                onClick={handleClear}
              />
            )}
            <ChevronDown className="h-4 w-4 shrink-0" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          "w-[var(--radix-popover-trigger-width)] p-1",
          "bg-popover text-popover-foreground rounded-md border shadow-md",
          className
        )}
        align="start"
      >
        <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
          {options.map((option) => (
            <div
              key={option.value}
              className={cn(
                "relative flex w-full cursor-default items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none select-none",
                "focus:bg-accent focus:text-accent-foreground",
                "hover:bg-accent hover:text-accent-foreground",
                selected.includes(option.value) ? "bg-accent/50" : ""
              )}
              onClick={() => handleToggle(option.value)}
            >
              <span className="flex-1 truncate">{option.label}</span>
              {selected.includes(option.value) && (
                <span className="absolute right-2 flex size-3.5 items-center justify-center">
                  <Check className="size-4" />
                </span>
              )}
            </div>
          ))}
        </div>
        {selected.length > 0 && (
           <div className="border-t border-border p-1 mt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="w-full text-xs h-auto py-1.5 justify-center text-muted-foreground hover:text-foreground"
            >
              Clear all
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
