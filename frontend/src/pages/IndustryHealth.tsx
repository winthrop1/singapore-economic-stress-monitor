import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChangeBar } from "@/components/industry-health/ChangeBar";
import { TrendChart } from "@/components/industry-health/TrendChart";
import { INDUSTRY_DATA_PATH, useIndustryData } from "@/hooks/useIndustryData";
import {
  capitalise,
  describeChange,
  describeIndustry,
  formatPercent,
  questionToAsk,
  summariseEconomy,
  type IndustryData,
} from "@/lib/industry";

const PORTFOLIO_URL = import.meta.env.VITE_PORTFOLIO_URL || "https://winthrop.here/";
const GITHUB_URL =
  import.meta.env.VITE_PROJECT_GITHUB_URL || "https://github.com/winthrop1/singapore-economic-stress-monitor";
const DEFAULT_INDUSTRY = "food-and-beverage-services";
const DATASETS = [
  { name: "Economic growth", id: "d_a5ff719648a0e6d4b4c623ee383ab686" },
  { name: "Consumer prices", id: "d_bdaff844e3ef89d39fceb962ff8f0791" },
  { name: "Unemployment", id: "d_b816a930bca0eb19fdf20fcbfcdd4c39" },
];

const shell = "mx-auto max-w-[1200px] px-4 sm:px-8";
const link = "text-health-link underline underline-offset-4 hover:no-underline";

function Figure({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div>
      <p>{label}</p>
      <p className="text-5xl font-bold leading-tight tracking-tight">{formatPercent(value)}</p>
      <p className="text-[15px] text-health-soft">{note}</p>
    </div>
  );
}

const STEPS = [
  { title: "Public data", text: "data.gov.sg publishes figures on growth, prices and unemployment." },
  { title: "Monthly refresh", text: "On the 1st, GitHub Actions downloads them and checks that the needed rows are there." },
  { title: "One data file", text: "The results are saved as one file. If a check fails, the last good file stays." },
  { title: "Page and other tools", text: "Vercel republishes the site. This page and other tools read the same file." },
];

function HowItWorks() {
  return (
    <section className="border-t border-health-line py-10" aria-labelledby="how-it-works-title">
      <h2 id="how-it-works-title" className="text-2xl font-semibold leading-tight">How it works</h2>
      <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-lg bg-health-mist p-4">
            <h3 className="font-semibold">
              {i + 1}. {step.title}
            </h3>
            <p className="mt-1 text-[15px]">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AboutData({ headline }: { headline: IndustryData["headline"] }) {
  const sets = [
    {
      ...DATASETS[0],
      holds: "How much each industry grew or shrank from a year earlier. Percentages only, no dollar amounts.",
      latest: `Every quarter. Latest: ${headline.growth.period.label}.`,
    },
    {
      ...DATASETS[1],
      holds: "A price level for about 200 items. The yearly price change on this page is worked out from it.",
      latest: `Every month. Latest: ${headline.inflation.period.label}.`,
    },
    {
      ...DATASETS[2],
      holds: "The share of the workforce looking for work without a job, smoothed for usual seasonal swings.",
      latest: `Every quarter. Latest: ${headline.unemployment.period.label}.`,
    },
  ];

  return (
    <section id="about-data" className="scroll-mt-4 border-t border-health-line py-10" aria-labelledby="about-data-title">
      <h2 id="about-data-title" className="text-2xl font-semibold leading-tight">About the data</h2>
      <p className="mt-1 text-health-soft">Three public datasets from data.gov.sg, checked for new figures every month.</p>

      <div className="mt-5 grid gap-x-10 gap-y-6 md:grid-cols-3">
        {sets.map((set) => (
          <div key={set.id}>
            <h3 className="font-semibold">
              <a className={link} href={`https://data.gov.sg/datasets/${set.id}/view`} target="_blank" rel="noopener noreferrer">
                {set.name}
              </a>
            </h3>
            <p className="mt-1">{set.holds}</p>
            <p className="mt-1 text-[15px] text-health-soft">{set.latest}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-x-14 gap-y-6 md:grid-cols-2">
        <div>
          <h3 className="text-xl font-semibold">What growth measures</h3>
          <p className="mt-1.5">
            Value added: what an industry produces, minus what it buys from others to produce it. It is not profit or total
            sales. All value added, plus taxes such as GST, makes up GDP, the size of the economy.
          </p>
        </div>
        <div className="rounded-lg bg-health-mist p-4">
          <h3 className="font-semibold">A made-up example</h3>
          <p className="mt-1.5">
            A cafe sells $10 of coffee using $4 of beans, milk and cups. It has added $6 of value. If it adds $6.60 a year
            later at the same prices, it has grown 10%.
          </p>
        </div>
      </div>
    </section>
  );
}

function Dashboard({ data }: { data: IndustryData }) {
  const [params, setParams] = useSearchParams();
  const detail = useRef<HTMLElement>(null);
  const { headline, industries, economy, quarters, prices } = data;
  const economyLatest = economy[economy.length - 1];
  const period = headline.growth.period.label;

  const wanted = params.get("industry") ?? DEFAULT_INDUSTRY;
  const industry = industries.find((i) => i.id === wanted) ?? industries[0];
  const select = (id: string) => setParams({ industry: id }, { replace: true, preventScrollReset: true });

  const pickFromList = (id: string) => {
    select(id);
    // On narrow screens the details sit above the list, out of view.
    if (!window.matchMedia("(min-width: 1024px)").matches) detail.current?.scrollIntoView();
  };

  const values = [0, ...industries.map((i) => i.latest)];
  const priceValues = [0, ...prices.map((p) => p.change)];
  const example = {
    name: industry.name,
    latest: industry.latest,
    status: industry.status,
  };

  return (
    <>
      <section className="bg-health-sky pb-9" aria-label="Singapore at a glance">
        <div className={shell}>
          <div className="grid gap-x-10 gap-y-6 sm:grid-cols-3">
            <Figure
              label="Economic growth"
              value={headline.growth.value}
              note={describeChange(headline.growth.value, headline.growth.previous, "the quarter before")}
            />
            <Figure
              label="Price rises (inflation)"
              value={headline.inflation.value}
              note={describeChange(
                headline.inflation.value,
                headline.inflation.previous,
                `in ${headline.inflation.previousPeriod?.label ?? "the month before"}`,
              )}
            />
            <Figure
              label="Unemployment"
              value={headline.unemployment.value}
              note={describeChange(headline.unemployment.value, headline.unemployment.previous, "the quarter before")}
            />
          </div>
          <p className="mt-6 text-lg font-semibold">{summariseEconomy(data)}</p>
          <p className="mt-1.5 max-w-[760px] text-health-soft">
            Growth means how much more value an industry added than a year ago, with price changes removed.{" "}
            <a className={link} href="#about-data">About the data</a>
          </p>
        </div>
      </section>

      <main className={shell}>
        <div className="grid grid-cols-1 gap-x-14 gap-y-10 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section ref={detail} className="scroll-mt-4" aria-labelledby="industry-name">
            <label htmlFor="industry" className="mb-1.5 block font-semibold">Choose an industry</label>
            <select
              id="industry"
              value={industry.id}
              onChange={(event) => select(event.target.value)}
              className="h-12 w-full max-w-md rounded-lg border border-health-axis bg-white px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-health-up"
            >
              {industries.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>

            <div aria-live="polite">
              <h2 id="industry-name" className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2">
                <span className="sr-only">{industry.name}: </span>
                <span className="text-6xl font-bold leading-none tracking-tight">{formatPercent(industry.latest)}</span>
                <span className="text-xl font-semibold">{capitalise(industry.status)}</span>
              </h2>
              <p className="mt-3 max-w-[600px] text-lg">{describeIndustry(industry, economyLatest)}</p>
            </div>

            <TrendChart key={industry.id} growth={industry.growth} economy={economy} quarters={quarters} />

            <div className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              <div>
                <h3 className="mb-1.5 text-xl font-semibold">Prices customers are paying</h3>
                {industry.relatedPrices.length ? (
                  <>
                    <p className="mb-1.5 text-sm text-health-soft">Change from a year ago, {headline.inflation.period.label}</p>
                    <dl>
                      {industry.relatedPrices.map((price) => (
                        <div key={price.name} className="flex justify-between gap-3 border-b border-health-line py-2">
                          <dt>{price.name}</dt>
                          <dd className="font-semibold">{formatPercent(price.change)}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : (
                  <p>No consumer price in this data matches this industry closely.</p>
                )}
              </div>
              <div>
                <h3 className="mb-1.5 text-xl font-semibold">What a lender could ask</h3>
                <p>{questionToAsk(industry, economyLatest)}</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold leading-tight">Fastest growing to shrinking</h2>
            <p className="mb-3 mt-1 text-[15px] text-health-soft">Change from a year ago, {period}. Select one for details.</p>
            {industries.map((i) => (
              <button
                key={i.id}
                type="button"
                aria-pressed={i.id === industry.id}
                onClick={() => pickFromList(i.id)}
                className={`grid min-h-11 w-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_62px] items-center gap-3 rounded-lg px-2.5 py-1 text-left text-[15px] leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-health-up ${
                  i.id === industry.id ? "bg-health-sky font-semibold" : "hover:bg-health-mist"
                }`}
              >
                <span>{i.name}</span>
                <ChangeBar value={i.latest} high={Math.max(...values)} low={Math.min(...values)} />
                <span className="text-right font-semibold">{formatPercent(i.latest)}</span>
              </button>
            ))}
          </section>
        </div>

        <details className="border-t border-health-line py-4">
          <summary className="min-h-7 cursor-pointer font-semibold">See the figures as a table</summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-[15px]">
              <thead>
                <tr className="bg-health-mist">
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">Industry</th>
                  {quarters.slice(-4).reverse().map((q) => (
                    <th key={q.id} scope="col" className="px-3 py-2.5 text-right font-semibold">{q.short}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[{ id: "economy", name: "Whole economy", growth: economy }, ...industries].map((row) => (
                  <tr key={row.id} className="border-b border-health-line">
                    <th scope="row" className="px-3 py-2.5 text-left font-medium">{row.name}</th>
                    {row.growth.slice(-4).reverse().map((value, i) => (
                      <td key={i} className="px-3 py-2.5 text-right tabular-nums">{formatPercent(value)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <div className="grid grid-cols-1 gap-x-14 gap-y-10 border-t border-health-line py-10 lg:grid-cols-2">
          <section>
            <h2 className="text-2xl font-semibold leading-tight">What is getting more expensive</h2>
            <p className="mb-3 mt-1 text-[15px] text-health-soft">
              Selected prices, change from a year ago, {headline.inflation.period.label}. All prices together:{" "}
              {formatPercent(headline.inflation.value)}.
            </p>
            {prices.map((price) => (
              <div key={price.name} className="grid min-h-9 grid-cols-[minmax(0,150px)_minmax(0,1fr)_60px] items-center gap-3">
                <span>{price.name}</span>
                <ChangeBar value={price.change} high={Math.max(...priceValues)} low={Math.min(...priceValues)} />
                <span className="text-right font-semibold">{formatPercent(price.change)}</span>
              </div>
            ))}
          </section>
          <section>
            <h2 className="text-2xl font-semibold leading-tight">Use this data in another system</h2>
            <p className="mb-3 mt-1 text-[15px] text-health-soft">
              Another tool can read the same figures from one web address.{" "}
              <a className={link} href={INDUSTRY_DATA_PATH}>Open the data file</a>
            </p>
            <pre tabIndex={0} aria-label="Example of the data" className="overflow-x-auto rounded-lg bg-health-ink p-4 text-sm leading-relaxed text-health-mist">
              {`GET ${INDUSTRY_DATA_PATH}\n\nPart of the answer:\n${JSON.stringify(example, null, 2)}`}
            </pre>
          </section>
        </div>

        <HowItWorks />
        <AboutData headline={headline} />
      </main>
    </>
  );
}

const IndustryHealth = () => {
  const { data, isError, refetch } = useIndustryData();
  useEffect(() => {
    document.title = "Singapore industry health check";
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  // The sections only exist once the data has loaded, so follow a link such as #about-data then.
  const loaded = Boolean(data);
  useEffect(() => {
    if (!loaded || !window.location.hash) return;
    // Wait for the web font, which changes line lengths and so where the section sits.
    const jump = () => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    Promise.resolve(document.fonts?.ready).then(jump);
  }, [loaded]);

  return (
    <div className="min-h-screen bg-white font-figtree leading-normal text-health-ink">
      <header className="bg-health-sky pb-7 pt-10">
        <div className={shell}>
          <h1 className="text-[clamp(2rem,4.4vw,3rem)] font-bold leading-[1.08] tracking-tight">Singapore industry health check</h1>
          <p className="mt-3 max-w-[760px] text-lg">
            See which industries are growing, which are shrinking, and how prices are moving.
          </p>
          <p className="mt-1.5 max-w-[760px] text-health-soft">
            Example scenario: a small-business lending team checking a customer's industry before a meeting.
          </p>
        </div>
      </header>

      {data ? (
        <Dashboard data={data} />
      ) : (
        <main className={`${shell} min-h-[60vh] py-10`} role="status">
          {isError ? (
            <>
              <p>The figures could not be loaded.</p>
              <button type="button" onClick={() => refetch()} className={`mt-2 min-h-11 ${link}`}>Try again</button>
            </>
          ) : (
            <p>Loading the latest figures…</p>
          )}
        </main>
      )}

      <footer className="bg-health-mist py-7 text-[15px]">
        <div className={shell}>
          <p className="max-w-[900px]">
            <strong>What this can't tell you:</strong> how one company is doing, or who will repay a loan. It shows industry
            conditions only.
          </p>
          <nav className="mt-4 flex flex-wrap gap-x-6" aria-label="More">
            <Link className={`inline-flex min-h-11 items-center ${link}`} to="/stress-score">Economic stress score</Link>
            <a className={`inline-flex min-h-11 items-center ${link}`} href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              See the code
            </a>
            <a className={`inline-flex min-h-11 items-center ${link}`} href={PORTFOLIO_URL}>Back to portfolio</a>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default IndustryHealth;
