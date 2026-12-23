import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Check, LoaderCircle, Minus } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  ACTION_COLOR_CLASSES,
  ACTION_LABELS,
  CHECK_IDS,
  CHECK_NAMES,
  NETWORK_ERROR_MESSAGE,
  RATE_LIMIT_MESSAGE,
  SOURCE_LABELS,
  displayReason,
  firstValidationMessage,
  getApiBaseUrl,
  type ApiPreset,
  type Decision,
} from "@/lib/ar3";

export const Route = createFileRoute("/batch")({
  ssr: false,
  component: BatchPage,
  head: () => ({
    meta: [
      { title: "Sample batch — AR3" },
      {
        name: "description",
        content:
          "A merchant's queue of failed payments, decided at once: how much is safe to retry, what to stop, and what needs a person.",
      },
      { property: "og:title", content: "Sample batch — AR3" },
      { property: "og:type", content: "website" },
    ],
  }),
});

const BATCH_TIMEOUT_MS = 60_000;

type BatchPayment = Omit<ApiPreset, "name"> & { payment_id: string };

type BatchRow = {
  payment_id: string;
  method: string;
  channel: string;
  error_code: string;
  amount_paise: number;
  decision: Decision;
};

type BatchSummary = {
  payments: number;
  amount_at_risk_paise: number;
  safe_to_retry_paise: number;
  ask_customer_paise: number;
  stopped_paise: number;
  to_a_person_paise: number;
  by_action: Record<string, number>;
  blocked_by_safety_checks: number;
};

type BatchResult = { rows: BatchRow[]; summary: BatchSummary };

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const channelLabel = (channel: string) => (channel === "RECURRING" ? "Recurring" : "Live checkout");

function BatchPage() {
  const [payments, setPayments] = useState<BatchPayment[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [useModel, setUseModel] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<BatchResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${getApiBaseUrl()}/v1/demo/batch/sample`, { headers: { Accept: "application/json" } })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data: unknown = await response.json();
        if (!cancelled) setPayments(Array.isArray(data) ? (data as BatchPayment[]) : []);
      })
      .catch(() => {
        if (!cancelled) setLoadError(NETWORK_ERROR_MESSAGE);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const decideAll = async () => {
    setErrorMessage(null);
    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), BATCH_TIMEOUT_MS);
    try {
      const response = await fetch(`${getApiBaseUrl()}/v1/demo/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ payments, use_model: useModel }),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (response.status === 429) return setErrorMessage(RATE_LIMIT_MESSAGE);
      if (!response.ok) return setErrorMessage(firstValidationMessage(body) ?? NETWORK_ERROR_MESSAGE);
      if (!body || typeof body !== "object" || !("rows" in body) || !("summary" in body)) {
        return setErrorMessage(NETWORK_ERROR_MESSAGE);
      }
      setResult(body as BatchResult);
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const tiles = result
    ? [
        { label: "Amount at risk", value: result.summary.amount_at_risk_paise, cls: "text-foreground" },
        { label: "Safe to retry", value: result.summary.safe_to_retry_paise, cls: "text-status-retry-now" },
        { label: "Ask customer", value: result.summary.ask_customer_paise, cls: "text-status-ask-customer" },
        { label: "Stopped", value: result.summary.stopped_paise, cls: "text-status-stop" },
        { label: "To a person", value: result.summary.to_a_person_paise, cls: "text-status-human-review" },
      ]
    : [];

  const decisions = new Map(result?.rows.map((row) => [row.payment_id, row]) ?? []);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 py-8 sm:px-8">
      <section>
        <h1 className="mb-2 font-headline text-headline-lg text-balance text-foreground">Sample batch</h1>
        <p className="max-w-prose font-body text-body-lg text-pretty text-muted-foreground">
          A merchant's morning queue of failed payments: subscriptions, checkouts, UPI AutoPay and PayPal.
          AR3 decides all of them at once and shows where the money goes. Sandbox: no real money moves.
        </p>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-border bg-card p-6">
        <label className="inline-flex cursor-pointer select-none items-center gap-2 font-label text-label-lg text-foreground">
          <input
            type="checkbox"
            checked={useModel}
            onChange={(event) => setUseModel(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-6 w-11 rounded-full bg-surface-container-highest transition-colors duration-150 ease-out after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-card after:shadow-sm after:transition-transform after:duration-150 peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
          />
          Use AI model <span className="font-body text-body-md text-muted-foreground">(at most 5 unknown rows)</span>
        </label>
        <Button
          type="button"
          onClick={() => void decideAll()}
          disabled={isLoading || payments.length === 0}
          className="min-h-10 rounded-[6px] px-8 font-label text-label-lg !text-primary-foreground"
        >
          {isLoading ? (
            <>
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> Deciding {payments.length}…
            </>
          ) : (
            `Decide all ${payments.length || ""}`.trim()
          )}
        </Button>
      </section>

      {(errorMessage || loadError) && (
        <div role="alert" className="flex items-start gap-2 rounded-[6px] border border-destructive/20 bg-destructive/10 p-3 font-body text-body-md text-destructive">
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage ?? loadError}</span>
        </div>
      )}

      {result && (
        <section aria-label="Money summary" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map((tile) => (
            <div key={tile.label} className="rounded-[6px] border border-border bg-card p-5">
              <p className={`font-display text-title-lg tabular-nums ${tile.cls}`}>{rupees(tile.value)}</p>
              <p className="mt-1 font-label text-label-md text-muted-foreground">{tile.label}</p>
            </div>
          ))}
        </section>
      )}

      <section className="w-full overflow-x-auto rounded-[6px] border border-border bg-card">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted">
              {["Payment", "Method", "Channel", "Error code", "Amount", "Action", "Decided by", "Safety checks"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-label text-label-md text-muted-foreground">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {payments.map((payment) => {
              const row = decisions.get(payment.payment_id);
              return (
                <tr key={payment.payment_id}>
                  <td className="px-4 py-3 font-mono text-mono-sm text-foreground">{payment.payment_id}</td>
                  <td className="px-4 py-3 font-body text-body-md text-foreground">{payment.method}</td>
                  <td className="px-4 py-3 font-body text-body-md text-muted-foreground">{channelLabel(payment.channel)}</td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-foreground">{payment.error_code}</td>
                  <td className="px-4 py-3 font-body text-body-md tabular-nums text-foreground">{rupees(payment.amount_paise)}</td>
                  <td className="px-4 py-3">
                    {row ? (
                      <span className="inline-flex items-center gap-2 font-label text-label-lg text-foreground">
                        <span aria-hidden="true" className={`h-3 w-3 rounded-[3px] ${ACTION_COLOR_CLASSES[row.decision.action]}`} />
                        {ACTION_LABELS[row.decision.action]}
                      </span>
                    ) : null}
                    {row ? (
                      <p className="mt-1 max-w-[280px] font-body text-[13px] leading-snug text-muted-foreground">{displayReason(row.decision.reason)}</p>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-muted-foreground">
                    {row ? SOURCE_LABELS[row.decision.source] : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {row ? <CheckStrip decision={row.decision} /> : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {result && (
        <p className="font-body text-body-md text-muted-foreground">
          Without the AI, unknown codes go to a person; with it on, at most 5 unknown rows are read by the model.
        </p>
      )}
    </main>
  );
}

function CheckStrip({ decision }: { decision: Decision }) {
  return (
    <div className="flex flex-wrap gap-0.5" aria-label="17 safety checks">
      {decision.checks.map((check, index) => {
        const known = CHECK_IDS.indexOf(check.name as (typeof CHECK_IDS)[number]);
        const name = known >= 0 ? CHECK_NAMES[known] : check.name;
        const changed = check.status === "changed";
        const passed = check.status === "passed";
        const Icon = changed ? AlertTriangle : passed ? Check : Minus;
        const cls = changed
          ? "bg-status-stop-bg text-status-stop"
          : passed
            ? "bg-status-passed-bg text-status-passed"
            : "bg-status-neutral-bg text-status-neutral";
        const state = changed ? "Changed decision" : passed ? "Passed" : "Not relevant";
        return (
          <span
            key={`${check.name}-${index}`}
            title={`${name}: ${state}`}
            aria-label={`${name}: ${state}`}
            className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${cls}`}
          >
            <Icon aria-hidden="true" className="h-2.5 w-2.5" />
          </span>
        );
      })}
    </div>
  );
}
