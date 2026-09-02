import Link from "next/link";
import {
  ArrowRight,
  Car,
  CreditCard,
  Download,
  Gauge,
  Plug,
  Smartphone,
  Timer,
  Wrench,
} from "lucide-react";

const FEATURES = [
  {
    icon: Wrench,
    title: "Every repair order in one place",
    text: "Orders opened in your DMS land in the control tower automatically — service type, priority and promised time included.",
  },
  {
    icon: Gauge,
    title: "Technician assignment",
    text: "Assign the technician responsible for each order and watch your team's workload in real time.",
  },
  {
    icon: Timer,
    title: "Promised vs. actual time",
    text: "Every stage is timed, so you catch a job running late before the customer does.",
  },
  {
    icon: Smartphone,
    title: "Customer portal",
    text: "Customers follow their own service from their phone instead of calling the service drive.",
  },
  {
    icon: CreditCard,
    title: "Pay before pickup",
    text: "Customers pay by card or digital wallet from the portal and skip the cashier line.",
  },
  {
    icon: Car,
    title: "Rides while they wait",
    text: "A customer who leaves the car can request a ride without leaving your dealership's experience.",
  },
];

const SETUP_STEPS = [
  { title: "Add your store", text: "Name and location — what your customers will see." },
  { title: "Create your login", text: "One manager account. Add your team later." },
  { title: "Connect your systems", text: "Pick your DMS, payments and ride partner, or skip and do it later." },
];

export default function LandingPage() {
  return (
    <div className="flex-1">
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700">
            <Plug size={13} />
            Works with the DMS and tools your store already runs
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            The control tower for your service department
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-ink-soft sm:text-lg">
            Follow every repair order from check-in to delivery, give customers a live view of their
            own service, and keep your promised times honest — without replacing the DMS you use today.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/tower"
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Open the control tower
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/portal"
              className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-canvas"
            >
              See the customer portal
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={18} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-3.5 py-1.5 text-xs font-semibold text-success-700">
              <Download size={13} />
              Install it yourself
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-ink sm:text-3xl">
              Up and running in about two minutes
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-ink-soft">
              No technician, no config files, no support ticket. The first time you open the app it
              walks your service manager through setup.
            </p>
          </div>

          <ol className="mt-10 grid gap-4 sm:grid-cols-3">
            {SETUP_STEPS.map((step, index) => (
              <li key={step.title} className="rounded-xl border border-line bg-canvas p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h2 className="text-xl font-semibold text-ink sm:text-2xl">
          A pilot that runs on your own service drive
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-ink-soft">
          This workspace ships with sample repair orders so your team can try the whole flow today.
          In production, each connector is pointed at the DMS, payment processor and ride partner
          your dealership already uses.
        </p>
        <Link
          href="/integrations"
          className="mt-7 inline-flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-canvas"
        >
          See available integrations
          <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
