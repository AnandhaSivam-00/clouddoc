"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";

import { cn } from "./utils";

function Progress({
  className,
  value = 0,
  range = 100,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  value?: number;
  range?: number;
}) {
   const percentage = Math.min(
    Math.max((value / range) * 100, 0),
    100
  );

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full",
        className,
      )}
      style={{
        backgroundColor: 'rgba(var(--theme-primary-rgb), 0.2)',
      }}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full w-full flex-1 transition-all"
        style={{ 
          transform: `translateX(-${100 - percentage}%)`,
          backgroundColor: 'var(--theme-accent)',
        }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
