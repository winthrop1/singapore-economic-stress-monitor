import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chartRange, describeChange, describeIndustry, formatPercent, questionToAsk, summariseEconomy, type IndustryData } from "@/lib/industry";

const data: IndustryData = JSON.parse(readFileSync("public/data/industries.json", "utf8"));

describe("industry data file", () => {
  it("lines up every industry with the quarters, ranked by latest growth", () => {
    expect(data.industries).toHaveLength(17);
    expect(data.economy).toHaveLength(data.quarters.length);
    data.industries.forEach((industry, i) => {
      expect(industry.growth).toHaveLength(data.quarters.length);
      expect(industry.latest).toBe(industry.growth.at(-1));
      if (i > 0) expect(industry.latest).toBeLessThanOrEqual(data.industries[i - 1].latest);
    });
  });

  it("uses growth with price changes removed", () => {
    expect(data.headline.growth.value).toBe(data.economy.at(-1));
  });
});

describe("plain-language text", () => {
  const industry = { id: "x", name: "Example", latest: -2.1, status: "shrinking", growth: [1, -1, 0, -2.1], relatedPrices: [] };

  it("formats and compares figures", () => {
    expect(formatPercent(-2.1)).toBe("\u22122.1%");
    expect(describeChange(2.3, 1.9, "in October 2026")).toBe("Up from 1.9% in October 2026");
    expect(describeChange(2, 2, "the quarter before")).toBe("Same as the quarter before");
  });

  it("counts only quarters that shrank", () => {
    expect(describeIndustry(industry, 6.1)).toBe(
      "Example shrank 2.1% from a year ago. The whole economy grew 6.1%. This industry shrank in 2 of the last 4 quarters.",
    );
  });

  it("says when the economy itself is shrinking", () => {
    const falling = { ...data, headline: { ...data.headline, growth: { ...data.headline.growth, value: -1 } } };
    expect(summariseEconomy(falling)).toMatch(/^The economy is shrinking\./);
  });

  it("asks a different question for each pattern", () => {
    const ask = (latest: number, growth: number[]) => questionToAsk({ ...industry, latest, growth }, 6.1);
    expect(ask(-2, [-1, -1, 1, -2])).toMatch(/^How long/);
    expect(ask(-2, [1, 1, 1, -2])).toMatch(/^Is this a one-off/);
    expect(ask(9, [1, 9])).toMatch(/^Can the customer keep up/);
    expect(ask(2, [1, 2])).toBe("Where will new sales come from?");
  });

  it("keeps zero inside the chart", () => {
    expect(chartRange([3, 12])).toEqual({ high: 15, low: 0 });
    expect(chartRange([-7, -1])).toEqual({ high: 0, low: -10 });
  });
});
