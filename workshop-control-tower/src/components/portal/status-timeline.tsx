import { CheckCircle2 } from "lucide-react";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { OrderStatus } from "@/lib/types";

export default function StatusTimeline({ status }: { status: OrderStatus }) {
  const currentIndex = statusIndex(status);

  return (
    <ol>
      {STATUS_FLOW.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        const isLast = index === STATUS_FLOW.length - 1;

        return (
          <li key={step.key} className="relative flex gap-3 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={`absolute left-[11px] top-6 h-full w-0.5 ${
                  done ? "bg-brand-500" : "bg-line"
                }`}
              />
            )}
            <span
              className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                done
                  ? "bg-brand-600 text-white"
                  : current
                    ? "bg-surface ring-2 ring-brand-500"
                    : "bg-canvas text-ink-faint"
              }`}
            >
              {done ? (
                <CheckCircle2 size={15} />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${current ? "bg-brand-600" : "bg-line-strong"}`}
                />
              )}
            </span>
            <div>
              <p
                className={`text-sm font-semibold ${
                  current ? "text-ink" : done ? "text-ink-soft" : "text-ink-faint"
                }`}
              >
                {step.customerLabel}
                {current && (
                  <span className="ml-2 rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success-700">
                    Now
                  </span>
                )}
              </p>
              <p className="text-xs text-ink-faint">{step.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
