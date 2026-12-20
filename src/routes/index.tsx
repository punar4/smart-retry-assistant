import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Clipboard,
  LoaderCircle,
  Minus,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ACTION_COLOR_CLASSES,
  ACTION_LABELS,
  CHECK_IDS,
  CHECK_NAMES,
  DECISION_TIMEOUT_MS,
  DEFAULT_FORM,
  NETWORK_ERROR_MESSAGE,
  RATE_LIMIT_MESSAGE,
  SOURCE_LABELS,
  categoryLabel,
  createDecisionPayload,
  fetchDemoPresets,
  firstValidationMessage,
  getApiBaseUrl,
  parseTraceEvents,
  signatureLabel,
  waitLabel,
  type ApiPreset,
  type Decision,
  type FormValues,
  type TraceEvent,
} from "@/lib/ar3";

const demoPresetsQueryOptions = queryOptions({
  queryKey: ["ar3-demo-presets"],
  queryFn: fetchDemoPresets,
  retry: false,
  staleTime: 60_000,
});

export const Route = createFileRoute("/")({
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(demoPresetsQueryOptions),
  component: TryPaymentPage,
  errorComponent: RouteLoadError,
  notFoundComponent: () => <div className="min-h-screen bg-background" />,
  head: () => ({
    meta: [
      { title: "Try a failed payment — AR3" },
      {
        name: "description",
        content:
          "Pick an example or type your own failure. AR3 checks its rule table, asks the AI if needed, and runs 17 safety checks. Sandbox: no real money moves.",
      },
      { property: "og:title", content: "Try a failed payment — AR3" },
      {
        property: "og:description",
        content:
          "Pick an example or type your own failure. AR3 checks its rule table, asks the AI if needed, and runs 17 safety checks. Sandbox: no real money moves.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const presetDisplayNames: Record<string, string> = {
  "UPI AutoPay, bank down": "UPI AutoPay bank down",
  "Card checkout, gateway error": "Card gateway error",
  "UPI, debit failed (no reason)": "UPI debit failed",
  "Card, suspected fraud": "Card suspected fraud",
  "Mastercard: do not retry (MAC 03)": "Mastercard do-not-retry",
  "Already paid (duplicate)": "Already paid duplicate",
  "Prompt injection in the error text": "Prompt injection in the error text",
};

function RouteLoadError({ error, reset }: ErrorComponentProps) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-8">
      <div className="rounded-[16px] border border-border bg-card p-8 shadow-card">
        <h1 className="font-headline text-headline-md text-foreground">This page didn't load</h1>
        <p className="mt-2 font-body text-body-md text-muted-foreground">
          {error instanceof Error ? error.message : NETWORK_ERROR_MESSAGE}
        </p>
        <Button className="mt-6" onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}

function TryPaymentPage() {
  const { data: presetResult } = useSuspenseQuery(demoPresetsQueryOptions);
  const [form, setForm] = useState<FormValues>(DEFAULT_FORM);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [safetyReadout, setSafetyReadout] = useState("Hover any pill to inspect its safety check name.");
  const healthPingStarted = useRef(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [isTraceLoading, setIsTraceLoading] = useState(false);
  const [traceEvents, setTraceEvents] = useState<TraceEvent[] | null>(null);
  const [traceError, setTraceError] = useState<string | null>(null);

  useEffect(() => {
    if (healthPingStarted.current) return;
    healthPingStarted.current = true;
    void fetch(`${getApiBaseUrl()}/healthz`).catch(() => undefined);
  }, []);

  const updateForm = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setActivePreset(null);
  };

  const loadPreset = (preset: ApiPreset) => {
    setForm({
      method: preset.method,
      channel: preset.channel,
      errorCode: preset.error_code,
      errorDescription: preset.error_description,
      amountRupees: String(preset.amount_paise / 100),
      attemptNumber: String(preset.attempt_number ?? 1),
      network: preset.network ?? "",
      merchantAdviceCode: preset.merchant_advice_code ?? "",
    });
    setActivePreset(preset.name);
    setErrorMessage(null);
  };

  const submitDecision = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), DECISION_TIMEOUT_MS);

    try {
      const response = await fetch(`${getApiBaseUrl()}/v1/demo/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(createDecisionPayload(form, useModel)),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);

      if (response.status === 429) {
        setErrorMessage(RATE_LIMIT_MESSAGE);
        return;
      }
      if (response.status === 422) {
        setErrorMessage(firstValidationMessage(body) ?? NETWORK_ERROR_MESSAGE);
        return;
      }
      if (!response.ok) {
        setErrorMessage(firstValidationMessage(body) ?? NETWORK_ERROR_MESSAGE);
        return;
      }
      if (!body || typeof body !== "object" || !("action" in body)) {
        setErrorMessage(NETWORK_ERROR_MESSAGE);
        return;
      }

      setDecision(body as Decision);
      setCopied(false);
      setSafetyReadout("Hover any pill to inspect its safety check name.");
      setIsTimelineOpen(false);
      setTraceEvents(null);
      setTraceError(null);
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const [useModel, setUseModel] = useState(true);

  const copySignature = async () => {
    if (!decision?.signature) return;
    try {
      await navigator.clipboard.writeText(decision.signature);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const loadTimeline = async () => {
    if (!decision?.trace_id) return;

    setIsTimelineOpen(true);
    setIsTraceLoading(true);
    setTraceError(null);

    try {
      const response = await fetch(
        `${getApiBaseUrl()}/v1/demo/trace/${encodeURIComponent(decision.trace_id)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!response.ok) throw new Error("Trace request failed");

      const events = parseTraceEvents(await response.json().catch(() => null));
      if (!events) throw new Error("Trace response was invalid");
      setTraceEvents(events);
    } catch {
      setTraceEvents(null);
      setTraceError("Timeline unavailable.");
    } finally {
      setIsTraceLoading(false);
    }
  };

  const checkName = (name: string, index: number) => {
    const knownIndex = CHECK_IDS.indexOf(name as (typeof CHECK_IDS)[number]);
    return knownIndex >= 0 ? CHECK_NAMES[knownIndex] ?? name : CHECK_NAMES[index] ?? name;
  };

  const checkState = (status: string) => {
    if (status === "passed") {
      return { label: "Passed", Icon: Check, className: "bg-status-passed-bg text-status-passed" };
    }
    if (status === "changed") {
      return {
        label: "Changed decision",
        Icon: AlertTriangle,
        className: "bg-status-stop-bg text-status-stop",
      };
    }
    return { label: "Not relevant", Icon: Minus, className: "bg-status-neutral-bg text-status-neutral" };
  };

  const safetyChecks = decision?.checks ?? CHECK_IDS.map((name) => ({ name, status: "not_relevant" as const }));

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 py-12 sm:px-8">
      <section className="mb-8">
        <h1 className="mb-2 font-headline text-headline-lg text-balance text-foreground">
          Try a failed payment
        </h1>
        <p className="max-w-prose font-body text-body-lg text-pretty text-muted-foreground">
          Pick an example or type your own failure. AR3 checks its rule table, asks the AI if needed, and runs 17 safety checks. Sandbox: no real money moves.
        </p>
      </section>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-6">
          <section aria-labelledby="examples-heading" className="rounded-[16px] border border-border bg-card p-6 shadow-card">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 id="examples-heading" className="font-title text-title-md text-foreground">
                Example failures
              </h2>
              <span className="font-label text-label-sm text-muted-foreground">Click to load</span>
            </div>
            {presetResult.error && (
              <p role="alert" className="mb-3 rounded-[10px] bg-destructive/10 px-3 py-2 font-body text-body-md text-destructive">
                {presetResult.error}
              </p>
            )}
            <div className="flex flex-wrap gap-2" role="list" aria-label="Example failures">
              {presetResult.presets.map((preset) => {
                const label = presetDisplayNames[preset.name] ?? preset.name;
                const active = activePreset === preset.name;
                return (
                  <div key={preset.name} role="listitem">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => loadPreset(preset)}
                      className={`rounded-full border px-4 py-1.5 font-label text-label-md transition-colors duration-150 ease-out focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? "border-primary bg-primary-container text-on-primary-container"
                          : "border-border bg-muted text-foreground hover:border-primary"
                      }`}
                    >
                      {label}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <article className="flex flex-col gap-6 rounded-[16px] border border-border bg-card p-6 shadow-card">
            <header className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-foreground">Payment parameters</h2>
              <p className="font-body text-body-md text-muted-foreground">
                Adjust any field below and run the decision engine.
              </p>
            </header>

            <form className="flex flex-col gap-4" onSubmit={(event) => void submitDecision(event)}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="field-method" className="font-label text-label-md text-foreground">Method</Label>
                  <Select value={form.method} onValueChange={(value) => updateForm("method", value as FormValues["method"])}>
                    <SelectTrigger id="field-method" className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-body text-body-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="CARD">Card</SelectItem>
                      <SelectItem value="NETBANKING">Netbanking</SelectItem>
                      <SelectItem value="PAYPAL">PayPal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="field-channel" className="font-label text-label-md text-foreground">Channel</Label>
                  <Select value={form.channel} onValueChange={(value) => updateForm("channel", value as FormValues["channel"])}>
                    <SelectTrigger id="field-channel" className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-body text-body-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RECURRING">Recurring</SelectItem>
                      <SelectItem value="LIVE_CHECKOUT">Live checkout</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor="field-code" className="font-label text-label-md text-foreground">Error code</Label>
                <Input
                  id="field-code"
                  required
                  value={form.errorCode}
                  onChange={(event) => updateForm("errorCode", event.target.value)}
                  className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-mono text-mono-md"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor="field-description" className="font-label text-label-md text-foreground">Error description</Label>
                <Textarea
                  id="field-description"
                  rows={3}
                  value={form.errorDescription}
                  onChange={(event) => updateForm("errorDescription", event.target.value)}
                  className="min-h-20 rounded-[10px] border-border bg-card px-4 py-2 font-body text-body-md"
                />
              </div>

              {form.method === "CARD" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="field-network" className="font-label text-label-md text-foreground">Network</Label>
                    <Select
                      value={form.network || "UNSPECIFIED"}
                      onValueChange={(value) => updateForm("network", value === "UNSPECIFIED" ? "" : value as FormValues["network"])}
                    >
                      <SelectTrigger id="field-network" className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-body text-body-md">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UNSPECIFIED">Not specified</SelectItem>
                        <SelectItem value="VISA">Visa</SelectItem>
                        <SelectItem value="MASTERCARD">Mastercard</SelectItem>
                        <SelectItem value="RUPAY">RuPay</SelectItem>
                        <SelectItem value="AMEX">Amex</SelectItem>
                        <SelectItem value="OTHER">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="field-merchant-advice" className="font-label text-label-md text-foreground">Merchant advice code</Label>
                    <Input
                      id="field-merchant-advice"
                      value={form.merchantAdviceCode}
                      onChange={(event) => updateForm("merchantAdviceCode", event.target.value)}
                      className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-mono text-mono-md"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="field-amount" className="font-label text-label-md text-foreground">Amount in rupees</Label>
                  <div className="relative flex items-center">
                    <span aria-hidden="true" className="absolute left-4 font-body text-body-md text-muted-foreground">₹</span>
                    <Input
                      id="field-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      required
                      value={form.amountRupees}
                      onChange={(event) => updateForm("amountRupees", event.target.value)}
                      className="min-h-10 rounded-[10px] border-border bg-card pl-10 pr-4 py-2 font-body text-body-md tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="field-attempt" className="font-label text-label-md text-foreground">Attempt number</Label>
                  <Input
                    id="field-attempt"
                    type="number"
                    min="1"
                    max="1000"
                    required
                    value={form.attemptNumber}
                    onChange={(event) => updateForm("attemptNumber", event.target.value)}
                    className="min-h-10 rounded-[10px] border-border bg-card px-4 py-2 font-body text-body-md tabular-nums"
                  />
                </div>
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                <label className="inline-flex cursor-pointer select-none items-center gap-2 font-label text-label-lg text-foreground">
                  <input
                    type="checkbox"
                    checked={useModel}
                    onChange={(event) => setUseModel(event.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="relative h-6 w-11 rounded-full bg-surface-container-highest transition-colors duration-150 ease-out after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-card after:shadow-sm after:transition-transform after:duration-150 peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                  />
                  Use AI model
                </label>
                <Button type="submit" disabled={isLoading} className="min-h-10 rounded-[10px] px-8 font-label text-label-lg !text-primary-foreground">
                  {isLoading ? <><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> Deciding…</> : "Decide"}
                </Button>
              </footer>
            </form>
          </article>
        </div>

        <div className="lg:col-span-6">
          <article aria-labelledby="decision-heading" aria-busy={isLoading} className="flex flex-col gap-6 rounded-[16px] border border-border bg-card p-6 shadow-card sm:p-8">
            {errorMessage && (
              <div role="alert" className="flex items-start gap-2 rounded-[10px] border border-destructive/20 bg-destructive/10 p-3 font-body text-body-md text-destructive">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            {decision ? (
              <>
                <header className="flex flex-col gap-2 border-b border-border pb-6">
                  <span className="font-label text-label-md text-muted-foreground">AR3 Decision</span>
                  <div className="flex items-center gap-4">
                    <span aria-hidden="true" className={`h-7 w-7 shrink-0 rounded-[6px] ${ACTION_COLOR_CLASSES[decision.action]}`} />
                    <h2 id="decision-heading" className="font-display text-display-lg-mobile text-foreground md:text-display-lg">
                      {ACTION_LABELS[decision.action]}
                    </h2>
                  </div>
                  <p className="font-body text-body-lg text-pretty text-muted-foreground">{decision.reason}</p>
                </header>

                <section aria-labelledby="facts-heading">
                  <h3 id="facts-heading" className="sr-only">Decision facts</h3>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                    <Fact label="Diagnosis" value={categoryLabel(decision.category)} />
                    <Fact label="Confidence" value={`${Math.round(decision.confidence * 100)}%`} numeric />
                    <Fact label="Decided by" value={SOURCE_LABELS[decision.source]} />
                    <Fact label="Attempt" value={decision.attempt_number === null ? "None" : `${decision.attempt_number} of 3`} numeric />
                    <Fact label="Wait" value={waitLabel(decision)} numeric />
                    <Fact label="Request ID" value={decision.idempotency_key ?? "None"} mono />
                    <div className="flex min-w-0 flex-col gap-1">
                      <dt className="font-label text-label-md text-muted-foreground">Trace ID</dt>
                      <dd className="break-all font-mono text-mono-md text-foreground">{decision.trace_id}</dd>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isTraceLoading}
                        onClick={() => void loadTimeline()}
                        className="mt-1 w-fit rounded-[10px] border-border bg-muted font-label text-label-md"
                      >
                        {isTraceLoading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
                        View timeline
                      </Button>
                    </div>
                  </dl>
                </section>

                {isTimelineOpen && (
                  <section aria-label="Trace timeline" className="rounded-[12px] border border-border bg-muted/60 p-4">
                    <h3 className="mb-3 font-title text-title-md text-foreground">Trace timeline</h3>
                    {isTraceLoading && <p className="font-body text-body-md text-muted-foreground">Loading timeline…</p>}
                    {traceError && <p role="alert" className="font-body text-body-md text-destructive">{traceError}</p>}
                    {traceEvents?.length === 0 && <p className="font-body text-body-md text-muted-foreground">No timeline events.</p>}
                    {traceEvents && traceEvents.length > 0 && (
                      <ol className="flex flex-col divide-y divide-border" aria-label="Timeline events">
                        {traceEvents.map((event, index) => (
                          <li key={`${event.at}-${event.kind}-${index}`} className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                              <time className="font-mono text-mono-sm text-muted-foreground">{event.at}</time>
                              <span className="font-label text-label-md text-foreground">{event.kind}</span>
                            </div>
                            <p className="truncate font-body text-body-md text-muted-foreground" title={event.summary}>
                              {event.summary}
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                )}
              </>
            ) : (
              <header className="flex flex-col gap-2 border-b border-border pb-6">
                <span className="font-label text-label-md text-muted-foreground">AR3 Decision</span>
                <h2 id="decision-heading" className="font-display text-display-lg-mobile text-foreground md:text-display-lg">
                  Pick an example and press Decide
                </h2>
              </header>
            )}

            <section aria-labelledby="safety-checks-heading" className="flex flex-col gap-2 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="safety-checks-heading" className="font-title text-title-md text-foreground">Safety checks</h3>
                <div className="flex flex-wrap items-center gap-3 font-label text-label-sm">
                  <span className="inline-flex items-center gap-1 text-status-passed"><Check aria-hidden="true" className="h-3.5 w-3.5" />Passed</span>
                  <span className="inline-flex items-center gap-1 text-status-neutral"><Minus aria-hidden="true" className="h-3.5 w-3.5" />Not relevant</span>
                  <span className="inline-flex items-center gap-1 text-status-stop"><AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />Changed decision</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1" role="list" aria-label="17 safety checks">
                {safetyChecks.map((check, index) => {
                  const name = checkName(check.name, index);
                  const state = checkState(check.status);
                  const Icon = state.Icon;
                  return (
                    <span
                      key={`${check.name}-${index}`}
                      role="listitem"
                      tabIndex={0}
                      title={name}
                      aria-label={`${name}: ${state.label}`}
                      onMouseEnter={() => setSafetyReadout(`${index + 1}. ${name} — ${state.label}`)}
                      onFocus={() => setSafetyReadout(`${index + 1}. ${name} — ${state.label}`)}
                      className={`inline-flex h-7 w-7 cursor-default items-center justify-center rounded-full transition-transform duration-150 ease-out hover:scale-110 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${state.className}`}
                    >
                      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                    </span>
                  );
                })}
              </div>
              <p className="min-h-5 font-label text-label-sm text-muted-foreground" aria-live="polite">{safetyReadout}</p>
            </section>

            {decision && <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {decision.signature && (
                  <span role="status" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-status-retry-now-bg px-2 py-1 font-label text-label-sm text-status-retry-now">
                    <CheckCheck aria-hidden="true" className="h-3.5 w-3.5" />
                    Signed decision
                  </span>
                )}
                <code className="break-all font-mono text-mono-sm text-muted-foreground" title={decision.signature ?? undefined}>
                  {decision.signature ? signatureLabel(decision.signature) : "None"}
                </code>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!decision.signature}
                onClick={() => void copySignature()}
                className="shrink-0 rounded-[10px] border-border bg-muted font-label text-label-md"
              >
                {copied ? <Check aria-hidden="true" /> : <Clipboard aria-hidden="true" />}
                {copied ? "Copied" : "Copy signature"}
              </Button>
            </footer>}
          </article>
        </div>
      </div>
    </main>
  );
}

function Fact({ label, value, numeric = false, mono = false }: { label: string; value: string; numeric?: boolean; mono?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="font-label text-label-md text-muted-foreground">{label}</dt>
      <dd className={`break-words text-foreground ${mono ? "font-mono text-mono-md" : "font-title text-title-md"} ${numeric ? "tabular-nums" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
