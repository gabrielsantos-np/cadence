"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BarChartSpec, ChartSeries, LineChartSpec } from "@/lib/types";

const AXIS = { fontSize: 12, fill: "var(--color-muted-ink)" };
const GRID = "var(--color-line-soft)";

/** Shared frame: title, subtitle, plot, legend. Legend is always present for
 *  two or more series, so identity is never carried by colour alone. */
function ChartFrame({
  title,
  subtitle,
  series,
  children,
}: {
  title: string;
  subtitle?: string;
  series: ChartSeries[];
  children: React.ReactElement;
}) {
  // No `m-0` on the figure: Tailwind preflight already zeroes it, and an
  // explicit m-0 out-cascades the parent's space-y-*, collapsing the gap
  // between stacked charts to zero.
  return (
    <figure className="rounded-card border border-line bg-white p-5">
      <figcaption>
        <h4 className="text-[15px] font-bold leading-snug text-navy-900">
          {title}
        </h4>
        {subtitle && (
          <p className="mt-1 text-[13px] leading-snug text-muted-ink">
            {subtitle}
          </p>
        )}
      </figcaption>

      <div className="mt-4 h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {series.map((s) => (
          <li
            key={s.key}
            className="flex items-center gap-2 text-[12.5px] text-ink-soft"
          >
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ background: s.color }}
            />
            {s.label}
          </li>
        ))}
      </ul>
    </figure>
  );
}

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
  color?: string;
}

function makeTooltip(series: ChartSeries[], unit: string, xLabel: string) {
  function ChartTooltip({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: TooltipPayloadItem[];
    label?: string | number;
  }) {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-md">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">
          {xLabel} {label}
        </p>
        <ul className="mt-1.5 space-y-1">
          {payload.map((row) => {
            const s = series.find((x) => x.key === row.dataKey);
            if (!s) return null;
            return (
              <li
                key={s.key}
                className="flex items-center gap-2 text-[12.5px] text-ink-soft"
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: s.color }}
                />
                <span className="flex-1">{s.label}</span>
                <span className="font-mono font-semibold text-ink">
                  {row.value}
                  {unit}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return ChartTooltip;
}

/**
 * Axis ticks, shortened so they fit.
 *
 * Subscriber counts and ledger totals run to eight or nine digits, and the raw
 * value overflowed a 54px axis — the leading digits were clipped and the
 * rotated axis title collided with what was left, so "22000000" rendered as
 * "2000000" sitting above "6500000". Values below a thousand are untouched,
 * because percentages and CSAT scores are already short and compacting them
 * would lose precision that matters.
 */
function compactTick(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 1e9) return `${trimZero(value / 1e9)}bn`;
  if (magnitude >= 1e6) return `${trimZero(value / 1e6)}m`;
  if (magnitude >= 1e3) return `${trimZero(value / 1e3)}k`;
  return String(value);
}

function trimZero(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

export function LineChartCard({ chart }: { chart: LineChartSpec }) {
  const unit = chart.unit ?? "";
  const ChartTooltip = makeTooltip(chart.series, unit, chart.xLabel);

  return (
    <ChartFrame
      title={chart.title}
      subtitle={chart.subtitle}
      series={chart.series}
    >
      {/* Top margin leaves room for the marker's label, which renders above
            the plot area and is otherwise clipped by the chart edge. */}
      <LineChart data={chart.points} margin={{ top: 22, right: 16, bottom: 22, left: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey={chart.xKey}
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          label={{
            value: chart.xLabel,
            position: "insideBottom",
            offset: -14,
            style: { ...AXIS, fontSize: 11.5 },
          }}
        />
        <YAxis
          tick={AXIS}
          tickFormatter={compactTick}
          tickLine={false}
          axisLine={false}
          width={62}
          label={{
            value: chart.yLabel,
            angle: -90,
            position: "insideLeft",
            style: { ...AXIS, fontSize: 11.5, textAnchor: "middle" },
          }}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ stroke: "var(--color-line-strong)", strokeWidth: 1 }}
        />
        {chart.marker !== undefined && (
          <ReferenceLine
            x={chart.marker.x}
            stroke="var(--color-faint)"
            strokeDasharray="4 4"
            label={{
              value: chart.marker.label,
              position: "top",
              style: { ...AXIS, fontSize: 11 },
            }}
          />
        )}
        {chart.series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            strokeDasharray={s.dashed ? "5 4" : undefined}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
          />
        ))}
        <Legend content={() => null} />
      </LineChart>
    </ChartFrame>
  );
}

export function BarChartCard({ chart }: { chart: BarChartSpec }) {
  const unit = chart.unit ?? "";
  const ChartTooltip = makeTooltip(chart.series, unit, "");

  return (
    <ChartFrame
      title={chart.title}
      subtitle={chart.subtitle}
      series={chart.series}
    >
      <BarChart data={chart.points} margin={{ top: 8, right: 16, bottom: 8, left: 8 }} barGap={2}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey={chart.xKey}
          tick={AXIS}
          tickLine={false}
          axisLine={{ stroke: GRID }}
        />
        <YAxis
          tick={AXIS}
          tickFormatter={compactTick}
          tickLine={false}
          axisLine={false}
          width={62}
          label={{
            value: chart.yLabel,
            angle: -90,
            position: "insideLeft",
            style: { ...AXIS, fontSize: 11.5, textAnchor: "middle" },
          }}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ fill: "var(--color-sunken)" }}
        />
        {chart.series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={s.color}
            radius={[4, 4, 0, 0]}
            maxBarSize={34}
          />
        ))}
      </BarChart>
    </ChartFrame>
  );
}
