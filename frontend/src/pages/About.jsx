import { Award, Truck, Shield, Heart } from "lucide-react";
import Reviews from "../components/Reviews";

const SURFACE = "border border-line bg-surface";
const RADIUS = "rounded-2xl";

function About() {
  const reasons = [
    {
      icon: Award,
      title: "Premium quality",
      desc: "Hand-tested products from trusted brands worldwide.",
    },
    {
      icon: Truck,
      title: "Fast delivery",
      desc: "Same-day dispatch with tracked, insured shipping.",
    },
    {
      icon: Shield,
      title: "2-year warranty",
      desc: "Confidence with every purchase, hassle-free returns.",
    },
    {
      icon: Heart,
      title: "Customer love",
      desc: "Real reviews from real customers - read them below.",
    },
  ];

  const brands = ["Apple", "Samsung", "Anker", "RaviX", "Phison"];

  const delivery = [
    ["24h", "Order processing"],
    ["2-5 days", "Standard delivery"],
    ["Free", "Shipping over 10,000 LKR"],
  ];

  return (
    <main className="min-h-screen bg-page text-ink">
      {/* HERO */}
      <section className="relative overflow-hidden pt-32 pb-24 md:pt-40">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(var(--ink)/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--ink)/0.035)_1px,transparent_1px)] bg-[size:56px_56px]" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[700px] -translate-x-1/2 rounded-full bg-accent/10 blur-[150px]" />

        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Powering your devices with <span className="text-accent">premium accessories</span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted">
            RaviX Mobile Accessories was founded to deliver high-quality mobile
            accessories at honest prices, backed by service you can trust -
            from earbuds to power banks, every product passes our quality
            checklist before it ships.
          </p>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 md:px-10">
        <h2 className="mb-12 text-4xl font-bold md:text-5xl">Why choose RaviX</h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ icon: Icon, title, desc }) => (
            <div key={title} className={`${RADIUS} ${SURFACE} p-7 transition hover:border-accent/30`}>
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/25 bg-accent/5 text-accent">
                <Icon size={22} />
              </div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2.5 leading-relaxed text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DELIVERY INFO */}
      <section className="mx-auto max-w-[1360px] px-6 md:px-10">
        <div className={`grid divide-y divide-line sm:grid-cols-3 sm:divide-y-0 sm:divide-x ${SURFACE} ${RADIUS}`}>
          {delivery.map(([number, label]) => (
            <div key={label} className="px-8 py-10 text-center">
              <p className="text-4xl font-bold text-accent md:text-5xl">{number}</p>
              <p className="mt-2.5 text-muted">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TRUSTED BRANDS */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 md:px-10">
        <h2 className="mb-12 text-4xl font-bold md:text-5xl">Trusted brands</h2>

        <div className="flex flex-wrap gap-4">
          {brands.map((brand) => (
            <div
              key={brand}
              className={`${RADIUS} ${SURFACE} px-8 py-4 text-base font-semibold text-secondary transition hover:border-accent/30 hover:text-accent`}
            >
              {brand}
            </div>
          ))}
        </div>
      </section>

      <Reviews />
    </main>
  );
}

export default About;