export interface Period {
  id: string;
  label: string;
  short?: string;
}

export interface PriceChange {
  name: string;
  change: number;
}

export interface Industry {
  id: string;
  name: string;
  latest: number;
  status: string;
  /** Growth from a year ago, oldest quarter first. Lines up with IndustryData.quarters. */
  growth: number[];
  relatedPrices: PriceChange[];
}

interface Headline {
  value: number;
  previous: number;
  period: Period;
  previousPeriod?: Period;
}

export interface IndustryData {
  headline: { growth: Headline; inflation: Headline; unemployment: Headline };
  quarters: Period[];
  economy: number[];
  industries: Industry[];
  prices: PriceChange[];
}

export const formatPercent = (value: number) => `${value < 0 ? "\u2212" : ""}${Math.abs(value).toFixed(1)}%`;

export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function describeChange(value: number, previous: number, when: string): string {
  if (value === previous) return `Same as ${when}`;
  return `${value > previous ? "Up" : "Down"} from ${formatPercent(previous)} ${when}`;
}

const moved = (value: number) =>
  value === 0 ? "did not change" : `${value < 0 ? "shrank" : "grew"} ${formatPercent(Math.abs(value))}`;

export function summariseEconomy(data: IndustryData): string {
  const total = data.industries.length;
  const grew = data.industries.filter((i) => i.latest > 0).length;
  const shrank = data.industries.filter((i) => i.latest < 0).length;
  const growth = data.headline.growth.value;
  const opening =
    growth < 0 ? "The economy is shrinking." : shrank === 0 ? "The economy is growing." : "The economy is growing, but not evenly.";
  return `${opening} ${grew} of these ${total} industries grew and ${shrank} shrank.`;
}

export function describeIndustry(industry: Industry, economyLatest: number): string {
  const { name, latest, growth } = industry;
  const shrinking = latest < 0;
  const count = growth.filter((g) => (shrinking ? g < 0 : g > 0)).length;
  return `${name} ${moved(latest)} from a year ago. The whole economy ${moved(economyLatest)}. This industry ${
    shrinking ? "shrank" : "grew"
  } in ${count} of the last ${growth.length} quarters.`;
}

/** Falling in at least this share of the quarters shown counts as a long fall. */
const LONG_FALL_SHARE = 0.5;

export function questionToAsk(industry: Industry, economyLatest: number): string {
  const { latest, growth } = industry;
  if (latest < 0) {
    const fallingQuarters = growth.filter((g) => g < 0).length;
    return fallingQuarters >= growth.length * LONG_FALL_SHARE
      ? "How long can the customer cope if sales stay weak?"
      : "Is this a one-off for the customer, or a change they expect to last?";
  }
  if (latest > economyLatest) return "Can the customer keep up with demand, and is that what the loan is for?";
  return "Where will new sales come from?";
}

/** Chart limits rounded out to the nearest 5, always including zero. */
export function chartRange(...series: number[][]): { high: number; low: number } {
  const all = [0, ...series.flat()];
  return { high: Math.ceil(Math.max(...all) / 5) * 5, low: Math.floor(Math.min(...all) / 5) * 5 };
}
