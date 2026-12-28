import { Skeleton } from "@/components/ui/skeleton";
import type { Component } from "@/types/stress-monitor";

interface IndicatorsTableProps {
  components?: Component[];
  scoreMonth?: string;
  isLoading: boolean;
}

function formatMonth(value?: string): string {
  if (!value) return "";
  const parsed = new Date(`${value}-01`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-SG", { year: "numeric", month: "short" });
}

export function IndicatorsTable({ components, scoreMonth, isLoading }: IndicatorsTableProps) {
  if (isLoading) {
    return (
      <section className="py-8">
        <h2 className="text-2xl font-semibold text-foreground mb-6">The Three Indicators</h2>
        <Skeleton className="h-32 w-full" />
      </section>
    );
  }

  if (!components?.length) return null;

  return (
    <section className="py-8">
      <h2 className="text-2xl font-semibold text-foreground mb-2">The Three Indicators</h2>
      <p className="text-sm text-muted-foreground mb-6">
        Latest month with all three: {formatMonth(scoreMonth)}. Each score compares the latest reading with its own 3-year
        average, relative to how much it usually moves. Growth is flipped, because growth is good.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="py-2 pr-4 font-medium">Indicator</th>
              <th className="py-2 pr-4 font-medium text-right">Latest</th>
              <th className="py-2 pr-4 font-medium text-right">3-year avg</th>
              <th className="py-2 pr-4 font-medium text-right">Score</th>
              <th className="py-2 font-medium text-right">Weight</th>
            </tr>
          </thead>
          <tbody>
            {components.map((c) => (
              <tr key={c.name} className="border-b border-border/60">
                <td className="py-2 pr-4 text-foreground">{c.name}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{c.latest.toFixed(1)}%</td>
                <td className="py-2 pr-4 text-right tabular-nums">{c.average.toFixed(1)}%</td>
                <td className="py-2 pr-4 text-right tabular-nums font-medium">{c.score.toFixed(1)}</td>
                <td className="py-2 text-right tabular-nums">{Math.round(c.weight * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        GDP is year-on-year growth at current prices, so it includes price rises. Inflation is year-on-year change in the consumer price index.
      </p>
    </section>
  );
}
