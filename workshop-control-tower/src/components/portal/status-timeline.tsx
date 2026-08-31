import { CheckCircle2 } from "lucide-react";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { OrderStatus } from "@/lib/types";

export default function StatusTimeline({ status }: { status: OrderStatus }) {
  const idx = statusIndex(status);
  return (
    <ol className="space-y-0">
      {STATUS_FLOW.map((step, i) => {
        const done = i < idx;
        const current = i === idx;
        const isLast = i === STATUS_FLOW.length - 1;
        return (
          <li key={step.key} className="relative flex gap-3 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={`absolute left-[11px] top-6 h-full w-0.5 ${
                  done ? "bg-slate-900" : "bg-slate-200"
                }`}
              />
            )}
            <span
              className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                done
                  ? "bg-slate-900 text-white"
                  : current
                  ? "bg-white ring-2 ring-slate-900"
                  : "bg-slate-100 text-slate-300"
              }`}
            >
              {done ? (
                <CheckCircle2 size={15} />
              ) : (
                <span className={`h-2 w-2 rounded-full ${current ? "bg-slate-900" : "bg-slate-300"}`} />
              )}
            </span>
            <div>
              <p
                className={`text-sm font-semibold ${
                  current ? "text-slate-900" : done ? "text-slate-700" : "text-slate-400"
                }`}
              >
                {step.customerLabel}
                {current && (
                  <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    AGORA
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-400">{step.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
