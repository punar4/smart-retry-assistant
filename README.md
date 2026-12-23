# Smart Retry Assistant

Build this design as a React + TypeScript + Tailwind + shadcn/ui app named AR3, matching the attached Stitch HTML files and ar3_design_system.md exactly (colours, type, spacing). Three routes: / (Try a failed payment), /how-it-works, /results. Keep all text and numbers from the HTML files; don't invent new numbers.

Backend: the attached api.py and schemas.py. API base URL = import.meta.env.VITE_AR3_API_URL, default "" (same origin). No API keys in the frontend.
- GET {API}/v1/demo/presets → the example list; clicking one fills the form.
- POST {API}/v1/demo/decide with {"payment": {"payment_id": "demo", "method", "channel", "error_code", "error_description", "amount_paise", "attempt_number", "network"?, "merchant_advice_code"?}, "use_model": boolean}. The form takes rupees; send amount_paise = rupees * 100.
- Show the response with the Decision fields in schemas.py: action (RETRY_ALT_ACQUIRER "Retry now", RETRY_SCHEDULED "Retry later", PROMPT_CUSTOMER "Ask customer", STOP "Stop", HUMAN_REVIEW "Human review"; colours as in the design system), reason, category, confidence as %, source (RULE "Rule", LLM_FAST/LLM_ULTRA "AI read", POLICY "Safety check", FALLBACK "Sent to a person"), attempt_number, wait_minutes, idempotency_key as Request ID, signature (copy button).
- Safety strip: one pill per item in response.checks, in order, using the display names in try_a_failed_payment_v2.html (CHECK_NAMES matches CHECK_IDS); status passed = green tick, not_relevant = grey dash, changed = red.
- 429 → "Demo limit reached, try again in an hour"; 422 → first validation message; network error → "The demo server is waking up (free hosting), try again in 30 seconds". Loading state up to 40 s when the AI model is on.
Footer: "Sandbox demo. No real money moves." and a link to https://github.com/punar4/ar3/tree/v3.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ca5ea5c1-13ed-47e0-b311-34d249498ff6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
