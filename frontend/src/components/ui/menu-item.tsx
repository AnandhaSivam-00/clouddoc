import { cn } from "./utils";

export function MenuItem({
  icon,
  label,
  onClick,
  danger
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
        "hover:bg-white/10 text-left",
        danger ? "text-red-400" : "text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
