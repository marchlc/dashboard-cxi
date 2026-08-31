import { SLA_COLORS, formatMinutes, type SlaInfo } from "@/lib/sla";

export default function SlaBadge({ sla }: { sla: SlaInfo }) {
  const c = SLA_COLORS[sla.state];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {c.label}
      {sla.remainingMinutes != null && sla.state !== "idle" && (
        <span className="opacity-80">
          {sla.remainingMinutes >= 0
            ? `· faltam ${formatMinutes(sla.remainingMinutes)}`
            : `· ${formatMinutes(sla.remainingMinutes)} além`}
        </span>
      )}
    </span>
  );
}
