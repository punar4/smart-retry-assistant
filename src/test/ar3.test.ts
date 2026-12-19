import { describe, expect, it } from "vitest";

import {
  DEFAULT_DECISION,
  createDecisionPayload,
  firstValidationMessage,
  rupeesToPaise,
  signatureLabel,
} from "@/lib/ar3";

describe("AR3 demo request formatting", () => {
  it("converts rupees to paise", () => {
    expect(rupeesToPaise(499)).toBe(49900);
    expect(rupeesToPaise(12.34)).toBe(1234);
  });

  it("includes optional Mastercard details only when provided", () => {
    const payload = createDecisionPayload(
      {
        method: "CARD",
        channel: "RECURRING",
        errorCode: "05",
        errorDescription: "Do not honor",
        amountRupees: "499",
        attemptNumber: "2",
        network: "MASTERCARD",
        merchantAdviceCode: "03",
      },
      true,
    );

    expect(payload).toEqual({
      payment: {
        payment_id: "demo",
        method: "CARD",
        channel: "RECURRING",
        error_code: "05",
        error_description: "Do not honor",
        amount_paise: 49900,
        attempt_number: 2,
        network: "MASTERCARD",
        merchant_advice_code: "03",
      },
      use_model: true,
    });
  });

  it("uses the first API validation message", () => {
    expect(
      firstValidationMessage({
        detail: [{ msg: "ensure this value is greater than 0" }, { msg: "another issue" }],
      }),
    ).toBe("ensure this value is greater than 0");
  });

  it("keeps the signature display shortened like the supplied screen", () => {
    expect(signatureLabel(DEFAULT_DECISION.signature ?? "")).toBe("hmac_sha256_7a91e4b2...c802");
  });
});