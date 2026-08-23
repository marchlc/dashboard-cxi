import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { FunnelChartSpec } from "../../lib/types";

export function FunnelChart({ spec }: { spec: FunnelChartSpec }) {
  const data = spec.data;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 4 }}>
        <XAxis type="number" hide domain={[0, max]} />
        <YAxis type="category" dataKey="stage" width={92} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
        <Bar dataKey="count" radius={4} fill="#2563eb" maxBarSize={26}>
          <LabelList dataKey="count" position="right" style={{ fontSize: 12, fill: "currentColor" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
