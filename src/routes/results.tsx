import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/results")({
  component: ResultsPage,
  head: () => ({
    meta: [
      { title: "Results — AR3" },
      {
        name: "description",
        content:
          "Measured on 286 real public error codes from Stripe, Razorpay, Cashfree, PayPal, NPCI UPI, Visa and Mastercard docs, against two baselines: retry everything once, and rules only. These codes were also used while improving AR3; a fresh held-out set is next.",
      },
      { property: "og:title", content: "Results — AR3" },
      {
        property: "og:description",
        content:
          "Measured on 286 real public error codes from Stripe, Razorpay, Cashfree, PayPal, NPCI UPI, Visa and Mastercard docs, against two baselines: retry everything once, and rules only. These codes were also used while improving AR3; a fresh held-out set is next.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const metrics = [
  {
    value: "286",
    title: "Real public error codes tested",
    detail: "From gateway and card-network docs, none written by us.",
  },
  {
    value: "0",
    title: "Unsafe retries",
    detail: "Retrying everything made 129 on the same codes.",
  },
  {
    value: "153",
    title: "Automated tests",
    detail: "Rules, safety checks, prompt injection, network rules and the API. No API keys needed.",
  },
];

const columns = ["Metric", "Retry everything", "Rules only", "AR3"];
const rows = [
  ["Correct decisions", "17%", "20%", "88%"],
  ["Unsafe retries", "129", "0", "0"],
  ["Sent to a person", "0%", "100%", "26%"],
  ["Duplicate and fraud protection", "None", "Known codes only", "Rules + error-text checks"],
  ["Unknown free-text errors", "Retries blindly", "Sends to a person", "Two AI reads + 17 checks"],
  ["Decision record", "None", "None", "Signed, with all 17 checks recorded"],
];

function ResultsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 py-8 sm:px-8">
      <section>
        <h1 className="mb-2 font-headline text-headline-lg text-foreground">Results</h1>
        <p className="max-w-prose font-body text-body-lg text-pretty text-muted-foreground">
          Measured on 286 real public error codes from Stripe, Razorpay, Cashfree, PayPal, NPCI UPI, Visa and Mastercard docs, against two baselines: retry everything once, and rules only. These codes were also used while improving AR3; a fresh held-out set is next.
        </p>
      </section>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">Key benchmark metrics</h2>
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {metrics.map((metric) => (
            <article key={metric.title} className="flex h-full flex-col justify-between gap-2 rounded-[6px] border border-border bg-card p-8">
              <span className="font-display text-display-lg tabular-nums text-primary">{metric.value}</span>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-foreground">{metric.title}</h3>
                <p className="font-body text-body-md text-muted-foreground">{metric.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="history-heading" className="flex flex-col gap-4">
        <h2 id="history-heading" className="font-headline text-headline-md text-foreground">How the score moved</h2>
        <ol className="flex flex-col gap-2 font-body text-body-lg text-foreground">
          <li><span className="font-title tabular-nums">98%</span> on the first 150 test cases.</li>
          <li><span className="font-title tabular-nums">81%</span> on the first run over 286 real public error codes, with 3 unsafe retries.</li>
          <li><span className="font-title tabular-nums">88%</span> and 0 unsafe after fixes, on the same 286 codes, so not a fresh test.</li>
        </ol>
        <p className="font-body text-body-lg text-foreground">
          Same models on two providers: <span className="font-title">3.4x cheaper</span>, and no more changed decisions than a plain rerun.
        </p>
        <p className="font-body text-body-md text-muted-foreground">Measured on Nemotron 3. The live demo runs Nemotron 3.5.</p>
      </section>

      <section aria-labelledby="comparison-heading" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="comparison-heading" className="font-headline text-headline-md text-foreground">
            Retry everything vs Rules only vs AR3
          </h2>
          <span className="font-label text-label-md text-muted-foreground">
            286 real public error codes, AR3 on NVIDIA Nemotron
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-[6px] border border-border bg-card">
          <table className="w-full min-w-[720px] border-collapse text-left" aria-label="Benchmark comparison">
            <thead>
              <tr className="border-b border-border bg-muted">
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={`px-6 py-4 font-label text-label-md ${index === 3 ? "bg-primary-container/40 text-primary" : "text-muted-foreground"}`}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="border-b border-border last:border-b-0">
                  {row.map((cell, index) => (
                    index === 0 ? (
                      <th key={`${row[0]}-${cell}`} scope="row" className="px-6 py-4 font-body text-body-md text-foreground">
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={`${row[0]}-${index}`}
                        className={`px-6 py-4 font-body text-body-md ${index === 3 ? "bg-primary-container/20 font-title text-title-md text-primary" : "text-muted-foreground"} ${/[0-9]/.test(cell) ? "tabular-nums" : ""}`}
                      >
                        {cell}
                      </td>
                    )
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}