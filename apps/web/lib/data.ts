import type {
  AnswerBlock,
  BarChartSpec,
  Conversation,
  HistoryEntry,
  LineChartSpec,
  TraceStep,
} from "./types";

export const APP_NAME = "Cadence";
export const APP_TAGLINE = "Streaming Market Intelligence";

export const HISTORY: HistoryEntry[] = [
  { id: "h1", title: "Lumora+ price rises — churn and retention impact", timestamp: "Tue, 2:25pm" },
  { id: "h2", title: "Kestrel rise from 8th to 3rd in subscribers", timestamp: "Tue, 5:23pm" },
  { id: "h3", title: "Cinder launch ramp vs. Orikuma", timestamp: "Tue, 5:16pm" },
  { id: "h4", title: "Reality & Lifestyle decline and Solstice exit", timestamp: "Tue, 2:53pm" },
  { id: "h5", title: "Revenue per subscriber — who leads and why", timestamp: "Tue, 2:46pm" },
  { id: "h6", title: "Tidepool and Harborlight FY2025 revenue", timestamp: "Tue, 2:26pm" },
  { id: "h7", title: "Which genres are getting more competitive", timestamp: "Tue, 2:18pm" },
  { id: "h8", title: "Anthem Cup rights — effect on Kestrel viewing mix", timestamp: "Tue, 2:18pm" },
  { id: "h9", title: "First-year ramp benchmark for a new entrant", timestamp: "Tue, 2:12pm" },
  { id: "h10", title: "Market share by month since Jan 2024", timestamp: "Tue, 1:48pm" },
  { id: "h11", title: "Retention league table, latest quarter", timestamp: "Tue, 2:10am" },
  { id: "h12", title: "Grovehouse pricing power and add-on mix", timestamp: "Tue, 2:09am" },
];

export const ACTIVE_HISTORY_ID = "h1";

export const TRACE_STEPS: TraceStep[] = [
  {
    id: "s1",
    kind: "sql",
    label: "Looking up the profile and pricing of Lumora+",
    durationMs: 14_200,
    source: "Queried market dataset",
    sql: `SELECT service_id, service_name, parent_company, tier,
       base_price_usd, launch_date
FROM streaming_service
WHERE service_name ILIKE '%lumora%'`,
    columns: ["service_id", "service_name", "parent_company", "tier", "base_price_usd"],
    rows: [["1", "Lumora+", "Halcyon Media Group", "incumbent", "15.99"]],
    rowCount: 1,
  },
  {
    id: "s2",
    kind: "sql",
    label: "Finding every price change on record for Lumora+",
    durationMs: 11_800,
    source: "Queried market dataset",
    sql: `SELECT event_id, event_date, event_type, headline
FROM market_events
WHERE service_id = 1 AND event_type = 'price_change'
ORDER BY event_date`,
    columns: ["event_id", "event_date", "event_type", "headline"],
    rows: [
      ["3", "2024-05-01", "price_change", "Lumora+ raises standard tier from $12.99 to $14.49"],
      ["16", "2025-09-01", "price_change", "Lumora+ raises standard tier from $14.49 to $15.99"],
    ],
    rowCount: 2,
  },
  {
    id: "s3",
    kind: "sql",
    label: "Pulling cancellations and churn around each price rise",
    durationMs: 26_400,
    source: "Queried market dataset",
    sql: `SELECT event_id, month, months_from_event,
       cancellations, monthly_churn_pct
FROM v_price_change_impact
WHERE service_id = 1
ORDER BY event_id, month`,
    columns: ["event_id", "month", "months_from_event", "cancellations", "monthly_churn_pct"],
    rows: [
      ["3", "2024-04-01", "-1", "1111000", "2.64"],
      ["3", "2024-05-01", "0", "1353000", "3.19"],
      ["3", "2024-06-01", "1", "2178000", "5.15"],
      ["3", "2024-07-01", "2", "1814000", "4.31"],
      ["16", "2025-08-01", "-1", "1254000", "2.88"],
      ["16", "2025-09-01", "0", "1508000", "3.41"],
      ["16", "2025-10-01", "1", "2243000", "5.03"],
      ["16", "2025-11-01", "2", "1816000", "4.08"],
    ],
    rowCount: 16,
  },
  {
    id: "s4",
    kind: "sql",
    label: "Reviewing cohort retention for Lumora+ across all ten quarters",
    durationMs: 19_700,
    source: "Queried market dataset",
    sql: `SELECT quarter_start, retained_m1_pct, retained_m3_pct,
       retained_m6_pct, avg_tenure_months
FROM retention_cohorts
WHERE service_id = 1
ORDER BY quarter_start`,
    columns: ["quarter_start", "retained_m1_pct", "retained_m3_pct", "retained_m6_pct", "avg_tenure_months"],
    rows: [
      ["2024-01-01", "93.30", "81.21", "65.95", "11.6"],
      ["2024-04-01", "90.64", "74.47", "55.46", "8.3"],
      ["2025-07-01", "90.45", "74.01", "54.77", "8.2"],
      ["2025-10-01", "88.29", "68.82", "47.37", "6.7"],
      ["2026-04-01", "88.20", "68.60", "47.07", "6.6"],
    ],
    rowCount: 10,
  },
  {
    id: "s5",
    kind: "sql",
    label: "Also checking price rises at Tidepool and Grovehouse for comparison",
    durationMs: 22_100,
    source: "Queried market dataset",
    sql: `SELECT s.service_name, p.event_date, p.months_from_event,
       p.monthly_churn_pct
FROM v_price_change_impact p
JOIN streaming_service s USING (service_id)
WHERE p.service_id <> 1
  AND p.months_from_event BETWEEN -1 AND 2
ORDER BY s.service_name, p.month`,
    columns: ["service_name", "event_date", "months_from_event", "monthly_churn_pct"],
    rows: [
      ["Grovehouse", "2026-05-08", "-1", "1.60"],
      ["Grovehouse", "2026-05-08", "1", "2.54"],
      ["Tidepool", "2025-06-20", "-1", "2.54"],
      ["Tidepool", "2025-06-20", "1", "4.24"],
    ],
    rowCount: 8,
  },
  {
    id: "s6",
    kind: "sql",
    label: "Ranking Lumora+ retention against the rest of the market",
    durationMs: 17_300,
    source: "Queried market dataset",
    sql: `SELECT s.service_name, r.retained_m6_pct, r.avg_tenure_months
FROM retention_cohorts r
JOIN streaming_service s USING (service_id)
WHERE r.quarter_start = DATE '2026-04-01'
ORDER BY r.retained_m6_pct DESC`,
    columns: ["service_name", "retained_m6_pct", "avg_tenure_months"],
    rows: [
      ["Grovehouse", "87.32", "34.9"],
      ["Kinoloft", "82.33", "24.5"],
      ["Northgate Stream", "74.76", "16.5"],
      ["Solstice TV", "50.59", "7.3"],
      ["Lumora+", "47.07", "6.6"],
    ],
    rowCount: 10,
  },
  {
    id: "s7",
    kind: "search",
    label: 'Checking research notes: "price elasticity after a standard-tier increase"',
    durationMs: 15_900,
    query: "price elasticity after a standard-tier increase — streaming subscription benchmarks",
    results: [
      {
        title: "Panel note: churn response to standard-tier repricing",
        source: "Meridian Panel Analytics",
        reference: "MPA-2026-Q1-014",
        snippet:
          "Across the panel, cancellations peak one month after a price rise takes effect and decay over roughly two further months. Peak-to-baseline ratios cluster between 1.6× and 2.0×.",
      },
      {
        title: "Methodology: cohort retention vs. base churn",
        source: "Meridian Panel Analytics",
        reference: "MPA-METH-07",
        snippet:
          "Cohort retention tracks subscribers who joined in the quarter. Because new joiners churn faster than tenured ones, cohort figures run below what base cancellation rates imply.",
      },
      {
        title: "Coverage note: reporting entity and bundled disclosures",
        source: "Cobalt Research Group",
        reference: "CRG-COV-2026",
        snippet:
          "Where a parent reports two services jointly, the combined figure is repeated on each service row and flagged. It cannot be decomposed into standalone service revenue.",
      },
    ],
  },
  {
    id: "s8",
    kind: "sql",
    label: "Checking documented data gaps before drawing conclusions",
    durationMs: 8_600,
    source: "Queried market dataset",
    sql: `SELECT gap_id, affected_table, affected_period, description
FROM known_data_gaps
WHERE affected_table IN ('retention_cohorts', 'monthly_subscribers')`,
    columns: ["gap_id", "affected_table", "affected_period"],
    rows: [["2", "retention_cohorts", "2024-01 to 2024-12"]],
    rowCount: 1,
  },
  {
    id: "s9",
    kind: "note",
    label: "Prepared 2 charts and a scenario range",
    durationMs: 12_400,
    detail:
      "Aligned both price rises to a common months-from-event axis, and built the ten-quarter cohort retention series for Lumora+ at the 1-, 3- and 6-month horizons.",
  },
];

const CHURN_CHART: LineChartSpec = {
  title: "Monthly churn around each Lumora+ price rise",
  subtitle: "Aligned to months from the effective date · month 0 is when the new price took effect",
  xKey: "offset",
  xLabel: "Months from price rise",
  yLabel: "Monthly churn (%)",
  unit: "%",
  marker: { x: 0, label: "New price effective" },
  series: [
    { key: "rise1", label: "May 2024 · $12.99 → $14.49", color: "var(--color-chart-1)" },
    { key: "rise2", label: "Sep 2025 · $14.49 → $15.99", color: "var(--color-chart-2)" },
  ],
  points: [
    { offset: -3, rise1: 2.74, rise2: 2.92 },
    { offset: -2, rise1: 2.61, rise2: 3.14 },
    { offset: -1, rise1: 2.64, rise2: 2.88 },
    { offset: 0, rise1: 3.19, rise2: 3.41 },
    { offset: 1, rise1: 5.15, rise2: 5.03 },
    { offset: 2, rise1: 4.31, rise2: 4.08 },
    { offset: 3, rise1: 3.37, rise2: 3.15 },
    { offset: 4, rise1: 2.65, rise2: 3.23 },
  ],
};

const RETENTION_CHART: LineChartSpec = {
  title: "Lumora+ cohort retention never recovers between rises",
  subtitle: "Share of each quarter's joiners still subscribed 1, 3 and 6 months later",
  xKey: "quarter",
  xLabel: "Joining quarter",
  yLabel: "Retained (%)",
  unit: "%",
  series: [
    { key: "m1", label: "1 month", color: "var(--color-seq-1)" },
    { key: "m3", label: "3 months", color: "var(--color-seq-2)" },
    { key: "m6", label: "6 months", color: "var(--color-seq-3)" },
  ],
  points: [
    { quarter: "24 Q1", m1: 93.3, m3: 81.21, m6: 65.95 },
    { quarter: "24 Q2", m1: 90.64, m3: 74.47, m6: 55.46 },
    { quarter: "24 Q3", m1: 90.61, m3: 74.38, m6: 55.33 },
    { quarter: "24 Q4", m1: 90.57, m3: 74.29, m6: 55.19 },
    { quarter: "25 Q1", m1: 90.53, m3: 74.2, m6: 55.05 },
    { quarter: "25 Q2", m1: 90.49, m3: 74.1, m6: 54.91 },
    { quarter: "25 Q3", m1: 90.45, m3: 74.01, m6: 54.77 },
    { quarter: "25 Q4", m1: 88.29, m3: 68.82, m6: 47.37 },
    { quarter: "26 Q1", m1: 88.24, m3: 68.71, m6: 47.22 },
    { quarter: "26 Q2", m1: 88.2, m3: 68.6, m6: 47.07 },
  ],
};

const PEAK_CHURN_CHART: BarChartSpec = {
  title: "Peak churn after a price rise, by service",
  subtitle: "Baseline is the month before the rise; peak is the highest month within two months after",
  xKey: "service",
  yLabel: "Monthly churn (%)",
  unit: "%",
  series: [
    { key: "baseline", label: "Month before", color: "var(--color-seq-1)" },
    { key: "peak", label: "Peak after", color: "var(--color-seq-3)" },
  ],
  points: [
    { service: "Lumora+ ’24", baseline: 2.64, peak: 5.15 },
    { service: "Lumora+ ’25", baseline: 2.88, peak: 5.03 },
    { service: "Tidepool ’25", baseline: 2.54, peak: 4.24 },
    { service: "Grovehouse ’26", baseline: 1.6, peak: 2.54 },
  ],
};

export const ANSWER_BLOCKS: AnswerBlock[] = [
  {
    type: "text",
    text: "Both rises produced the same shape: cancellations peak **one month after** the new price takes effect, at roughly **1.8× baseline**, then decay over about two months. What did not recover is retention — the cohort that joins after each rise is permanently worse, and Lumora+ now has the **weakest 6-month retention in the market** despite still being the largest service.",
  },
  {
    type: "metrics",
    items: [
      { label: "Baseline monthly churn", value: "2.6–2.9%", note: "Month before each rise", trend: "flat" },
      { label: "Peak churn — 2024 rise", value: "5.15%", note: "June 2024, one month after", trend: "up" },
      { label: "Peak churn — 2025 rise", value: "5.03%", note: "October 2025, one month after", trend: "up" },
      { label: "6-month retention", value: "−18.9 pts", note: "65.95% → 47.07% across the window", trend: "down" },
    ],
  },
  {
    type: "finding",
    finding: {
      kicker: "Price rise 1",
      context: "Lumora+ · May 2024 · $12.99 → $14.49",
      accent: "blue",
      confidenceLabel: "Strong evidence",
      confidenceScore: 9,
      headline: "Churn nearly doubled one month after the rise, then decayed within three",
      body: "Churn ran 2.61–2.74% in the three months before. It rose to 3.19% in the effective month, peaked at 5.15% in June (2,178,000 cancellations against a ~1.1M baseline), fell to 4.31% in July, and was back to 2.65% by September. The subscriber base absorbed it — but the cohort joining that quarter did not.",
      soWhat:
        "The one-month lag is reliable enough to plan around: the cancellation spike lands the month after the bill changes, not the month the price does.",
    },
  },
  {
    type: "finding",
    finding: {
      kicker: "Price rise 2",
      context: "Lumora+ · September 2025 · $14.49 → $15.99",
      accent: "amber",
      confidenceLabel: "Strong evidence",
      confidenceScore: 9,
      headline: "The same spike, but from an already-degraded retention base",
      body: "Peak churn of 5.03% in October 2025 (2,243,000 cancellations) is almost identical to 2024's — so on the spike alone, the second rise looks no worse. The difference is what it did to cohorts: 6-month retention dropped from 54.77% (25 Q3) to 47.37% (25 Q4) and never came back, versus 65.95% before the first rise.",
      soWhat:
        "Judge a price rise on the retention step-down, not the churn spike. The spike is transient and roughly constant; the cohort damage is permanent and cumulative.",
    },
  },
  {
    type: "finding",
    finding: {
      kicker: "Cross-check",
      context: "Tidepool · June 2025 — Grovehouse · May 2026",
      accent: "green",
      confidenceLabel: "Moderate evidence",
      confidenceScore: 7,
      headline: "The +1 month peak holds across the market, but its size scales with retention quality",
      body: "Tidepool's June 2025 rise took churn from 2.54% to 4.24% (1.7×). Grovehouse's May 2026 rise took it from 1.60% to 2.54% (1.6×) — the same multiple, but from the market's lowest base, so the absolute damage was far smaller. The multiplier is roughly constant; what varies is the base it multiplies.",
      soWhat:
        "This is why Grovehouse can price at $18.99 and Lumora+ struggles at $15.99. Pricing headroom is a function of retention, not of scale.",
    },
  },
  {
    type: "finding",
    finding: {
      kicker: "Considered, set aside",
      context: "Northgate Stream · January 2025 outage",
      accent: "gray",
      setAside: true,
      confidenceLabel: "Set aside",
      confidenceScore: 0,
      headline: "The nine-hour outage left no measurable mark on churn",
      body: "Tested as an alternative explanation for elevated early-2025 cancellations. Northgate's outage drew press attention but its cancellations that month sit inside the normal seasonal range, and it affected a different service. It cannot account for anything in the Lumora+ series and is not used in the scenario below.",
    },
  },
  { type: "lineChart", chart: CHURN_CHART },
  { type: "lineChart", chart: RETENTION_CHART },
  { type: "barChart", chart: PEAK_CHURN_CHART },
  {
    type: "callout",
    tone: "warning",
    eyebrow: "Read the retention figures carefully",
    text: "Cohort retention tracks subscribers who joined in that quarter, not the whole base — it is not the inverse of the cancellation rate, and it runs lower because new joiners churn faster than tenured ones. The 6-month figures for 2026 Q1 and Q2 also extend past the end of the observation window, so treat those two as the provider's projection rather than an observed outcome.",
  },
  {
    type: "callout",
    tone: "assumption",
    eyebrow: "Assumption behind the third-rise scenario",
    text: "The range below assumes a comparable increase (~$1.50, roughly 10%) with no change to the ad-supported tier or bundling, and no competitor price move in the same quarter. A larger rise, or one matched by Northgate Stream, would break the analogy — only two observations exist for Lumora+, so this is a shape, not a forecast.",
  },
  {
    type: "bottomLine",
    text: "**Bottom line:** expect a third rise to produce another **~1.8× churn spike peaking one month after** the effective date — roughly **4.8–5.4% monthly churn**, or **2.1–2.4M cancellations** — decaying back to baseline within three months. That part is survivable and precedented. The real cost is the step-down that follows it: each of the first two rises cost **7–10 points of 6-month cohort retention**, permanently, and Lumora+ is now last in the market at 47.07%. A third would likely put it in the low 40s, at which point the price rise stops paying for itself.",
  },
];

export const INITIAL_CONVERSATION: Conversation = {
  id: "c1",
  title: "Lumora+ price rises — churn and retention impact",
  timestamp: "Tue, 2:25pm",
  messages: [
    {
      id: "m1",
      role: "user",
      text: "Lumora+ raised prices twice — what happened to cancellations and retention each time, and what should we expect if they raise prices again?",
    },
    {
      id: "m2",
      role: "engine",
      status: "done",
      steps: TRACE_STEPS,
      revealed: TRACE_STEPS.length,
      blocks: ANSWER_BLOCKS,
    },
  ],
};

export const SUGGESTED_PROMPTS = [
  "Which service has the best revenue per subscriber?",
  "How did Cinder's launch affect Orikuma?",
  "What happened to Reality & Lifestyle viewing?",
  "Compare retention for Lumora+, Kestrel and Grovehouse",
];
