"use client";

import { GripVerticalIcon } from "lucide-react";
import * as ResizablePrimitive from "react-resizable-panels";

import { cn } from "./utils";

// @ts-ignore - react-resizable-panels exports are not properly typed
const ResizablePanelGroup = ResizablePrimitive.PanelGroup;
// @ts-ignore
const ResizablePanel = ResizablePrimitive.Panel;
// @ts-ignore
const ResizableHandle = ResizablePrimitive.PanelResizeHandle;

function ResizablePanelGroupWrapper({
  className,
  ...props
}: any) {
  return (
    <ResizablePanelGroup
      data-slot="resizable-panel-group"
      className={cn(
        "flex h-full w-full data-[panel-group-direction=vertical]:flex-col",
        className,
      )}
      {...props}
    />
  );
}

function ResizablePanelWrapper({
  ...props
}: any) {
  return <ResizablePanel data-slot="resizable-panel" {...props} />;
}

function ResizableHandleWrapper({
  withHandle,
  className,
  ...props
}: any & {
  withHandle?: boolean;
}) {
  return (
    <ResizableHandle
      data-slot="resizable-handle"
      className={cn(
        "bg-border focus-visible:ring-ring relative flex w-px items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:outline-hidden data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:left-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:-translate-y-1/2 data-[panel-group-direction=vertical]:after:translate-x-0 [&[data-panel-group-direction=vertical]>div]:rotate-90",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <div className="bg-border z-10 flex h-4 w-3 items-center justify-center rounded-sm border">
          <GripVerticalIcon className="size-2.5" />
        </div>
      )}
    </ResizableHandle>
  );
}

export { ResizablePanelGroupWrapper as ResizablePanelGroup, ResizablePanelWrapper as ResizablePanel, ResizableHandleWrapper as ResizableHandle };
