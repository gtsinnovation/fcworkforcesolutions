import { Check, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Create your account", text: "Add your email and choose a password." },
  { title: "Verify your email", text: "Type the 6-digit code we send you." },
  { title: "Complete your assessment", text: "Answer the caregiver knowledge check." },
  { title: "Start onboarding", text: "Open your caregiver dashboard." },
];

export default function RegisterShell({ step = 0, title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-background px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
            <ShieldCheck className="h-5 w-5 text-accent-foreground" aria-hidden="true" />
          </div>
          <span className="font-heading text-sm font-bold uppercase tracking-wide text-primary">
            Family Care Workforce
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="grid lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
            <aside className="bg-primary px-6 py-6 text-primary-foreground sm:px-8 lg:py-9">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-foreground/60">
                Getting started
              </p>
              <h2 className="mt-2 font-heading text-xl font-bold">Three short steps</h2>
              <ol className="mt-5 space-y-4">
                {STEPS.map((item, index) => {
                  const done = index < step;
                  const active = index === step;
                  return (
                    <li key={item.title} className="flex gap-3">
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          done && "bg-accent text-accent-foreground",
                          active && "bg-primary-foreground text-primary",
                          !done && !active && "border border-primary-foreground/40 text-primary-foreground/70"
                        )}
                      >
                        {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                      </span>
                      <div>
                        <p
                          className={cn(
                            "text-sm font-semibold",
                            done || active ? "text-primary-foreground" : "text-primary-foreground/70"
                          )}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs leading-relaxed text-primary-foreground/60">{item.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-6 border-t border-primary-foreground/15 pt-4 text-xs leading-relaxed text-primary-foreground/60">
                Your details are only used to set up your caregiver account. You can change them later in your
                dashboard.
              </p>
            </aside>

            <div className="p-6 sm:p-8 lg:p-10">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-primary sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
              <div className="mt-6">{children}</div>
            </div>
          </div>
        </div>

        {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}