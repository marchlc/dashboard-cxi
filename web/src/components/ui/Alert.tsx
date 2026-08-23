import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type Tone = "success" | "danger";

const TONE_STYLES: Record<Tone, string> = {
  success:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
  danger:
    "bg-red-50 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30",
};

export function Alert({
  tone = "success",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border px-4 py-3 text-sm", TONE_STYLES[tone], className)}>{children}</div>
  );
}
