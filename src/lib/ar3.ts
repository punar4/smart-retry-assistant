export type PaymentMethod = "UPI" | "CARD" | "NETBANKING" | "PAYPAL";
export type PaymentChannel = "LIVE_CHECKOUT" | "RECURRING";
export type CardNetwork = "VISA" | "MASTERCARD" | "RUPAY" | "AMEX" | "OTHER";
export type DecisionAction =
  | "RETRY_ALT_ACQUIRER"
  | "RETRY_SCHEDULED"
  | "PROMPT_CUSTOMER"
  | "STOP"
  | "HUMAN_REVIEW";
export type FailureCategory =
  | "HARD_DECLINE"
  | "RISK"
  | "CUSTOMER_ACTION"
  | "ISSUER_TEMPORARY"
  | "GATEWAY_TEMPORARY"
  | "UNKNOWN";
export type DecisionSource = "RULE" | "LLM_FAST" | "LLM_ULTRA" | "POLICY" | "FALLBACK";
export type CheckStatus = "passed" | "not_relevant" | "changed";

export type ApiPreset = {
  name: string;
  method: PaymentMethod;
  channel: PaymentChannel;
  error_code: string;
  error_description: string;
  amount_paise: number;
  attempt_number?: number;
  network?: CardNetwork;
  merchant_advice_code?: string;
};

export type DemoPresetsResult = {
  presets: ApiPreset[];
  error: string | null;
};

export type FormValues = {
  method: PaymentMethod;
  channel: PaymentChannel;
  errorCode: string;
  errorDescription: string;
  amountRupees: string;
  attemptNumber: string;
  network: CardNetwork | "";
  merchantAdviceCode: string;
};

export type SafetyCheck = {
  name: string;
  status: CheckStatus;
};

export type Decision = {
  payment_id: string;
  trace_id: string;
  category: FailureCategory;
  action: DecisionAction;
  reason: string;
  confidence: number;
  source: DecisionSource;
  wait_minutes: number | null;
  checks: SafetyCheck[];
  idempotency_key: string | null;
  attempt_number: number | null;
  signature: string | null;
};

export type TraceEvent = {
  at: string;
  kind: string;
  summary: string;
};

export type DecidePayload = {
  payment: {
    payment_id: "demo";
    method: PaymentMethod;
    channel: PaymentChannel;
    error_code: string;
    error_description: string;
    amount_paise: number;
    attempt_number: number;
    network?: CardNetwork;
    merchant_advice_code?: string;
  };
  use_model: boolean;
};

export const DEFAULT_FORM: FormValues = {
  method: "UPI",
  channel: "RECURRING",
  errorCode: "BANK_503",
  errorDescription: "Remitter bank CBS not available",
  amountRupees: "1499",
  attemptNumber: "1",
  network: "",
  merchantAdviceCode: "",
};

export const ACTION_LABELS: Record<DecisionAction, string> = {
  RETRY_ALT_ACQUIRER: "Retry now",
  RETRY_SCHEDULED: "Retry later",
  PROMPT_CUSTOMER: "Ask customer",
  STOP: "Stop",
  HUMAN_REVIEW: "Human review",
};

export const ACTION_COLOR_CLASSES: Record<DecisionAction, string> = {
  RETRY_ALT_ACQUIRER: "bg-status-retry-now",
  RETRY_SCHEDULED: "bg-status-retry-later",
  PROMPT_CUSTOMER: "bg-status-ask-customer",
  STOP: "bg-status-stop",
  HUMAN_REVIEW: "bg-status-human-review",
};

export const SOURCE_LABELS: Record<DecisionSource, string> = {
  RULE: "Rule",
  LLM_FAST: "Nemotron",
  LLM_ULTRA: "Nemotron (larger model)",
  POLICY: "Safety check",
  FALLBACK: "Sent to a person",
};

export const CHECK_IDS = [
  "low_confidence",
  "retry_needs_agreement",
  "risk_never_retried",
  "risk_words_never_retried",
  "hard_decline_never_retried",
  "dead_words_never_retried",
  "alt_acquirer_only_for_gateway_glitch",
  "scheduled_retry_only_for_recurring",
  "prompt_only_when_customer_present",
  "network_rules",
  "network_budget",
  "issuer_said_stop",
  "not_final_or_duplicate",
  "retry_cap",
  "minimum_wait",
  "upi_off_peak",
  "suspicious_text",
] as const;

export const CHECK_NAMES = [
  "Low confidence goes to a person",
  "Two AI reads must agree",
  "Fraud and risk never retried",
  "Fraud words in the error text",
  "Hard declines never retried",
  "Dead card or wrong details",
  "Reroute only for gateway glitches",
  "Retry later only for recurring",
  "Ask the customer only if present",
  "Visa and Mastercard rules",
  "Network attempt limits",
  "Issuer said stop",
  "Duplicate or pending payment",
  "Retry cap",
  "Minimum wait",
  "UPI AutoPay off-peak",
  "Look-alike and hidden text",
] as const;

export const RATE_LIMIT_MESSAGE = "Demo limit reached, try again in an hour";
export const NETWORK_ERROR_MESSAGE =
  "The demo server is waking up (free hosting), try again in 30 seconds";
export const DECISION_TIMEOUT_MS = 40_000;

export function getApiBaseUrl(): string {
  return (import.meta.env["VITE_AR3_API_URL"] || "https://ar3-api.onrender.com").replace(/\/$/, "");
}

export function parseTraceEvents(body: unknown): TraceEvent[] | null {
  const rawEvents = Array.isArray(body)
    ? body
    : body && typeof body === "object" && "events" in body && Array.isArray(body.events)
      ? body.events
      : null;

  if (!rawEvents) return null;

  return rawEvents.flatMap((rawEvent): TraceEvent[] => {
    if (!rawEvent || typeof rawEvent !== "object") return [];

    const event = rawEvent as Record<string, unknown>;
    const at = event["at"];
    const kind = event["kind"];
    const summary = event["summary"] ?? event["message"] ?? event["description"];

    if (typeof at !== "string" || typeof kind !== "string") return [];

    return [{
      at,
      kind,
      summary: typeof summary === "string" ? summary : kind,
    }];
  });
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function createDecisionPayload(form: FormValues, useModel: boolean): DecidePayload {
  const payment: DecidePayload["payment"] = {
    payment_id: "demo",
    method: form.method,
    channel: form.channel,
    error_code: form.errorCode,
    error_description: form.errorDescription,
    amount_paise: rupeesToPaise(Number(form.amountRupees)),
    attempt_number: Number(form.attemptNumber),
  };

  if (form.network) payment.network = form.network;
  const adviceCode = form.merchantAdviceCode.trim();
  if (adviceCode) payment.merchant_advice_code = adviceCode;

  return { payment, use_model: useModel };
}

export function firstValidationMessage(body: unknown): string | null {
  if (!body || typeof body !== "object" || !("detail" in body)) return null;

  const detail = body.detail;
  if (typeof detail === "string") return detail;
  if (!Array.isArray(detail)) return null;

  const first = detail[0];
  if (!first || typeof first !== "object" || !("msg" in first)) return null;
  return typeof first.msg === "string" ? first.msg : null;
}

export async function fetchDemoPresets(): Promise<DemoPresetsResult> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/v1/demo/presets`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return { presets: [], error: RATE_LIMIT_MESSAGE };
    }

    const data: unknown = await response.json();
    return Array.isArray(data)
      ? { presets: data as ApiPreset[], error: null }
      : { presets: [], error: NETWORK_ERROR_MESSAGE };
  } catch {
    return { presets: [], error: NETWORK_ERROR_MESSAGE };
  }
}

export function categoryLabel(category: FailureCategory): string {
  const labels: Record<FailureCategory, string> = {
    HARD_DECLINE: "Hard decline",
    RISK: "Suspected fraud",
    CUSTOMER_ACTION: "Customer action needed",
    ISSUER_TEMPORARY: "Issuer outage",
    GATEWAY_TEMPORARY: "Gateway timeout",
    UNKNOWN: "Unknown",
  };
  return labels[category];
}

export function waitLabel(decision: Decision): string {
  if (decision.wait_minutes !== null) {
    return decision.wait_minutes === 0 ? "Immediate" : `${decision.wait_minutes} min`;
  }

  switch (decision.action) {
    case "RETRY_ALT_ACQUIRER":
      return "Immediate";
    case "STOP":
      return "Never";
    case "HUMAN_REVIEW":
      return "Hold";
    case "PROMPT_CUSTOMER":
    case "RETRY_SCHEDULED":
      return "None";
  }
}

export function signatureLabel(signature: string): string {
  return signature.includes("...") || signature.length > 32
    ? `${signature.slice(0, 20)}...${signature.slice(-4)}`
    : signature;
}

export const AI_UNAVAILABLE_MESSAGE = "The AI is unavailable right now, so AR3 sent this to a person.";

/** Reason text for people: hides raw provider error codes. */
export function displayReason(reason: string): string {
  return reason.includes("provider errors") ? AI_UNAVAILABLE_MESSAGE : reason;
}

/** Extra example shown on the Try page next to the server's examples. */
export const PAYPAL_PRESET: ApiPreset = {
  name: "PayPal server error",
  method: "PAYPAL",
  channel: "LIVE_CHECKOUT",
  error_code: "INTERNAL_SERVER_ERROR",
  error_description: "PayPal returned an internal server error while capturing the order",
  amount_paise: 418000,
};
