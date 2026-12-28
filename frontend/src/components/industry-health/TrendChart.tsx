import { useState } from "react";
import { chartRange, formatPercent, type Period } from "@/lib/industry";

interface TrendChartProps {
  growth: number[];
  economy: number[];
  quarters: Period[];
}

export function TrendChart({ growth, economy, quarters }: TrendChartProps) {
  const last = quarters.length - 1;
  const [active, setActive] = useState(last);
  const { high, low } = chartRange(growth, economy);
  const span = high - low || 1;
  const top = (value: number) => ((high - value) / span) * 100;
  const ticks = [...new Set([high, 0, low])];
  const step = 100 / quarters.length;
  const line = economy.map((value, i) => `${step * (i + 0.5)},${top(value)}`).join(" ");
  const describe = (i: number) =>
    `${quarters[i].label}: ${formatPercent(growth[i])}, whole economy ${formatPercent(economy[i])}`;

  return (
    <div>
      <h3 className="mt-7 text-xl font-semibold">Growth over three years</h3>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-health-soft" aria-hidden="true">
        <span><i className="mr-1.5 inline-block h-3 w-3 rounded-[3px] bg-health-up align-[-1px]" />Growing</span>
        <span><i className="mr-1.5 inline-block h-3 w-3 rounded-[3px] bg-health-down align-[-1px]" />Shrinking</span>
        <span><i className="mr-1.5 inline-block h-0.5 w-[18px] bg-health-ink align-middle" />Whole economy</span>
      </div>
      <p className="my-2.5 min-h-6 text-[15px] font-semibold">{describe(active)}</p>
      <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-2">
        <div className="relative h-[220px] text-[13px] text-health-soft" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${top(tick)}%` }}>
              {tick < 0 ? `\u2212${Math.abs(tick)}` : tick}%
            </span>
          ))}
        </div>
        <div className="relative h-[220px]" onMouseLeave={() => setActive(last)}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className={`absolute inset-x-0 h-px ${tick === 0 ? "bg-health-axis" : "bg-health-line"}`}
              style={{ top: `${top(tick)}%` }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {growth.map((value, i) => (
              <button
                key={quarters[i].id}
                type="button"
                aria-label={describe(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className={`relative min-w-0 flex-1 cursor-default rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-health-up ${
                  i === active ? "bg-health-up/10" : ""
                }`}
              >
                <span
                  className={`absolute left-1/2 w-[22px] max-w-[80%] -translate-x-1/2 ${
                    value < 0 ? "rounded-b bg-health-down" : "rounded-t bg-health-up"
                  }`}
                  style={{ top: `${top(Math.max(value, 0))}%`, height: `${(Math.abs(value) / span) * 100}%` }}
                />
              </button>
            ))}
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full text-health-ink"
          >
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <span />
        <div className="flex justify-between pt-1.5 text-[13px] text-health-soft" aria-hidden="true">
          <span>{quarters[0].short}</span>
          <span>{quarters[last].short}</span>
        </div>
      </div>
    </div>
  );
}
