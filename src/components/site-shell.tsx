import { ArrowUpRight } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";

const navigation = [
  { to: "/", label: "Try a failed payment" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/batch", label: "Sample batch" },
  { to: "/results", label: "Results" },
] as const;

export function SiteHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-4 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary font-headline text-label-lg font-semibold tracking-tight text-primary-foreground">
            AR3
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-title text-title-md leading-none text-foreground">AR3</span>
            <span className="mt-1 truncate font-label text-label-sm text-muted-foreground">
              Assess, then Retry, Reroute or Refuse
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex flex-wrap items-center gap-1">
          {navigation.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`rounded-[10px] px-4 py-2 font-label text-label-lg transition-colors duration-150 ease-out ${
                  active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 py-6 font-body text-body-md text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>Sandbox demo. No real money moves.</p>
        <a
          href="https://github.com/punar4/ar3/tree/v3"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 break-all font-label text-label-md text-primary hover:underline"
        >
          https://github.com/punar4/ar3/tree/v3
          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>
    </footer>
  );
}