import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Brain, ListChecks, Shield, UserRoundCheck } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  component: HowItWorksPage,
  head: () => ({
    meta: [
      { title: "How it works — AR3" },
      {
        name: "description",
        content:
          "The AI only diagnoses what kind of failure it is. Plain code picks the action, 17 fixed safety checks can only make it safer, and a person approves before any money moves.",
      },
      { property: "og:title", content: "How it works — AR3" },
      {
        property: "og:description",
        content:
          "The AI only diagnoses what kind of failure it is. Plain code picks the action, 17 fixed safety checks can only make it safer, and a person approves before any money moves.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const pipeline = [
  {
    title: "Rules",
    text: "32 known card, UPI and PayPal codes map straight to a diagnosis and action. No AI needed.",
    Icon: ListChecks,
  },
  {
    title: "AI reads twice",
    text: "Unknown codes: Nemotron reads twice, thinking off then on. Both must agree on the diagnosis, or a larger model breaks the tie. Otherwise a person decides.",
    Icon: Brain,
  },
  {
    title: "Safety checks",
    text: "17 fixed checks review every proposal. They can only make it safer: retry becomes stop or human review, never the other way.",
    Icon: Shield,
  },
  {
    title: "Human approval",
    text: "A person approves the exact plan before AR3 acts. One approval runs once and expires. Unsure cases wait in a review queue.",
    Icon: UserRoundCheck,
  },
];

const safetyGroups = [
  {
    title: "Don't trust the AI blindly",
    count: "3",
    checks: [
      ["Low confidence goes to a person", "An unsure diagnosis is never acted on."],
      ["Two AI reads must agree", "A retry suggested by the AI needs two matching reads."],
      ["Look-alike and hidden text", "Words hiding Cyrillic letters or invisible characters go to a person."],
    ],
  },
  {
    title: "Never retry danger",
    count: "5",
    checks: [
      ["Fraud and risk never retried", "A fraud or risk diagnosis always stops."],
      ["Fraud words in the error text", "Checks the raw text too, in English, Hindi and Kannada."],
      ["Hard declines never retried", "Expired or closed cards can never succeed."],
      ["Dead card or wrong details", "On a recurring payment, wrong PIN, UPI ID or CVV means notify, not retry."],
      ["Duplicate or pending payment", "Already paid stops; still in progress goes to a person."],
    ],
  },
  {
    title: "Right action for the situation",
    count: "3",
    checks: [
      ["Reroute only for gateway glitches", "Another acquirer only when our route failed, at checkout."],
      ["Retry later only for recurring", "Never makes a waiting customer wait."],
      ["Ask the customer only if present", "No prompts on an AutoPay nobody is watching."],
    ],
  },
  {
    title: "Card network and UPI rules",
    count: "4",
    checks: [
      ["Visa and Mastercard rules", "Visa never-retry codes and Mastercard advice codes and wait times."],
      ["Network attempt limits", "Mastercard 10 a day and 35 a month; Visa 15 a month; UPI AutoPay 1 + 3."],
      ["Issuer said stop", "Mastercard advice 03 or 21 blocks retries for 30 days."],
      ["UPI AutoPay off-peak", "Retries land outside 10:00-13:00 and 17:00-21:30 IST."],
    ],
  },
  {
    title: "Limits",
    count: "2",
    checks: [
      ["Retry cap", "At most 3 attempts, counted by AR3, not the caller."],
      ["Minimum wait", "Scheduled retries never fire too soon."],
    ],
  },
];

function HowItWorksPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-12 px-4 py-12 sm:px-8">
      <section>
        <h1 className="mb-2 font-headline text-headline-lg text-foreground">How it works</h1>
        <p className="max-w-prose font-body text-body-lg text-pretty text-muted-foreground">
          The AI only diagnoses what kind of failure it is. Plain code picks the action, 17 fixed safety checks can only make it safer, and a person approves before any money moves.
        </p>
      </section>

      <section aria-labelledby="flow-heading" className="flex flex-col gap-6">
        <h2 id="flow-heading" className="font-headline text-headline-md text-foreground">Decision pipeline</h2>
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
          {pipeline.map(({ title, text, Icon }, index) => (
            <article key={title} className="flex h-full flex-col gap-2 rounded-[16px] border border-border bg-card p-6 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                {index < pipeline.length - 1 && <ArrowRight aria-hidden="true" className="hidden h-4 w-4 text-muted-foreground xl:block" />}
              </div>
              <h3 className="mt-1 font-title text-title-lg text-foreground">{title}</h3>
              <p className="font-body text-body-md text-pretty text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="checks-grid-heading" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="checks-grid-heading" className="font-headline text-headline-md text-foreground">17 safety checks</h2>
          <span className="font-label text-label-md text-muted-foreground">
            In 5 groups. Each decision shows which passed, which did not apply and which changed it.
          </span>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
          {safetyGroups.map((group) => (
            <article key={group.title} className="flex h-full flex-col gap-4 rounded-[16px] border border-border bg-card p-6 shadow-card">
              <header className="flex items-center justify-between gap-2 border-b border-border pb-2">
                <h3 className="font-title text-title-md text-foreground">{group.title}</h3>
                <span className="rounded-full bg-primary-container px-2 py-1 font-label text-label-sm tabular-nums text-on-primary-container">
                  {group.count}
                </span>
              </header>
              <ul className="flex flex-col gap-3">
                {group.checks.map(([title, text]) => (
                  <li key={title} className="flex items-start gap-2">
                    <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-foreground">{title}</p>
                      <p className="font-body text-body-md text-muted-foreground">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}