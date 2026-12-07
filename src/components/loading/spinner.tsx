import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "h-3 w-3",
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
} as const;

interface SpinnerProps {
  size?: keyof typeof SIZE_CLASSES;
  label?: string;
  className?: string;
}

export function Spinner({ size = "sm", label, className }: SpinnerProps) {
  if (label) {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2"
      >
        <Loader2
          className={cn("animate-spin text-current", SIZE_CLASSES[size], className)}
          aria-hidden="true"
        />
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <Loader2
      className={cn("animate-spin text-current", SIZE_CLASSES[size], className)}
      aria-hidden="true"
    />
  );
}
