import { SLA_STYLES, formatMinutes, type SlaInfo } from "@/lib/sla";

export default function SlaBadge({ sla }: { sla: SlaInfo }) {
  const style = SLA_STYLES[sla.state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
      {sla.remainingMinutes != null && sla.state !== "waiting" && (
        <span className="opacity-80">
          {sla.remainingMinutes >= 0
            ? `· ${formatMinutes(sla.remainingMinutes)} left`
            : `· ${formatMinutes(Math.abs(sla.remainingMinutes))} over`}
        </span>
      )}
    </span>
  );
}
