import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { Section, SectionHeading } from "@/components/common/SectionHeading";
import { GradientText } from "@/components/motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/calculator";

type BillingTab = "build" | "upgrade";

interface Plan {
  id: string;
  name: string;
  tagline: string;
  pricePkr: string;
  billingNote: string;
  delivery: string;
  popular?: boolean;
  badge?: string;
  icon: typeof Rocket;
  features: string[];
  ctaText: string;
  presetService: string;
}

const buildPlans: Plan[] = [
  {
    id: "starter-pk",
    name: "Starter Business",
    tagline: "Ideal for startups, clinics, consultants & local service brands.",
    pricePkr: "50,000",
    billingNote: "One-time build • 50% advance",
    delivery: "7–10 Days Delivery",
    icon: Rocket,
    presetService: "Web Development",
    features: [
      "Up to 5 custom mobile-first responsive pages",
      "Floating WhatsApp click-to-chat & lead inquiry form",
      "Free SSL certificate & Google Search Console setup",
      "On-page SEO & fast Core Web Vitals optimization",
      "100% domain & hosting ownership in your name",
      "30 days free post-launch bug support",
    ],
    ctaText: "Book Starter Plan",
  },
  {
    id: "ecommerce-pk",
    name: "Growth & E-Commerce",
    tagline: "Built for Pakistani online stores, D2C brands & growing companies.",
    pricePkr: "85,000",
    billingNote: "One-time build • 2 milestone payments",
    delivery: "2–3 Weeks Delivery",
    popular: true,
    badge: "Most Popular in Pakistan",
    icon: Store,
    presetService: "Web Development",
    features: [
      "Up to 12 custom pages or full online store catalog",
      "COD + JazzCash, EasyPaisa, PayFast & Card checkout",
      "TCS / Leopards / Trax courier & order tracking ready",
      "Admin dashboard to manage products, orders & leads",
      "Technical SEO, schema markup & Meta Pixel integration",
      "60 days free support + team training session",
    ],
    ctaText: "Launch Growth Store",
  },
  {
    id: "custom-saas-pk",
    name: "Custom App & Security",
    tagline: "Full-stack React/Next.js portals, SaaS MVPs & hardened web apps.",
    pricePkr: "220,000",
    billingNote: "Starting price • Flexible milestone plan",
    delivery: "4–6 Weeks Delivery",
    icon: ShieldCheck,
    presetService: "Cybersecurity",
    features: [
      "Custom React / Next.js + Supabase / PostgreSQL architecture",
      "Role-based admin panel, client portals & booking workflows",
      "OWASP security hardening, rate limiting & vulnerability audit",
      "Stripe international + local Pakistani payment gateways",
      "99+ Lighthouse performance & automated cloud backups",
      "90 days priority support & dedicated Slack/WhatsApp channel",
    ],
    ctaText: "Request Custom Quote",
  },
];

const upgradePlans: Plan[] = [
  {
    id: "upgrade-refresh",
    name: "Speed & UI Redesign",
    tagline: "Upgrade an outdated or slow WordPress/custom site into a modern UI.",
    pricePkr: "25,000",
    billingNote: "One-time upgrade",
    delivery: "5–7 Days Turnaround",
    icon: RefreshCw,
    presetService: "UI/UX Design",
    features: [
      "Modern mobile-first UI overhaul without losing existing URLs",
      "Page speed optimization (image compression, caching & CWV)",
      "WhatsApp lead capture, call buttons & trust badges added",
      "Broken links, mobile layout & SSL/HTTPS fixes",
      "Zero downtime migration",
    ],
    ctaText: "Upgrade My Site",
  },
  {
    id: "upgrade-scale",
    name: "Store & Feature Expansion",
    tagline: "Add e-commerce, online payments, booking, or an admin dashboard.",
    pricePkr: "55,000",
    billingNote: "One-time feature upgrade",
    delivery: "10–14 Days Turnaround",
    popular: true,
    badge: "Best Value Upgrade",
    icon: ArrowUpRight,
    presetService: "Web Development",
    features: [
      "Convert informational site into a full E-Commerce or booking portal",
      "JazzCash, EasyPaisa, Stripe or Bank Transfer checkout setup",
      "Custom Supabase admin panel to edit projects, products & leads",
      "Technical SEO restructure + XML sitemap & schema markup",
      "45 days post-upgrade warranty & support",
    ],
    ctaText: "Add New Features",
  },
  {
    id: "care-retainer",
    name: "Monthly Care & Security",
    tagline: "Ongoing updates, backups, security monitoring & content changes.",
    pricePkr: "12,000",
    billingNote: "Per month • Cancel anytime",
    delivery: "24h Priority Response",
    icon: ShieldCheck,
    presetService: "Cybersecurity",
    features: [
      "Weekly cloud backups, uptime monitoring & malware scans",
      "Up to 6 hours/month of content, banner & page updates",
      "Monthly security patch & dependency updates",
      "Google Search Console & speed health check report",
      "Direct WhatsApp priority support with SecStackHQ engineers",
    ],
    ctaText: "Start Care Plan",
  },
];

export function PricingSection() {
  const [activeTab, setActiveTab] = useState<BillingTab>("build");
  const plans = activeTab === "build" ? buildPlans : upgradePlans;

  return (
    <Section id="pricing">
      {/* Header */}
      <div className="mx-auto max-w-3xl text-center">
        <SectionHeading
          eyebrow="Transparent PKR Pricing"
          title={
            <>
              Tailored packages for <GradientText>Pakistani businesses</GradientText>
            </>
          }
          description="Clear, honest pricing in Pakistani Rupees — whether you are launching a brand-new website or upgrading an existing one."
        />

        {/* Build vs Upgrade Switcher */}
        <div className="mt-6 inline-flex w-full max-w-md rounded-full border border-border bg-card/80 p-1.5 shadow-sm backdrop-blur sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab("build")}
            className={cn(
              "flex-1 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:px-6 sm:text-sm cursor-pointer",
              activeTab === "build"
                ? "bg-[#2f6bff] text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            New Website Deals
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upgrade")}
            className={cn(
              "flex-1 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:px-6 sm:text-sm cursor-pointer",
              activeTab === "upgrade"
                ? "bg-[#2f6bff] text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Website Upgrade Plans
          </button>
        </div>
      </div>

      {/* Responsive Pricing Grid */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-7">
        {plans.map((plan, index) => {
          const Icon = plan.icon;
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className={cn(
                "relative flex flex-col justify-between rounded-3xl border bg-card p-6 shadow-depth transition-all sm:p-8",
                plan.popular
                  ? "border-[#2f6bff] ring-2 ring-[#2f6bff]/20 lg:-translate-y-1.5"
                  : "border-border/80 hover:border-primary/40"
              )}
            >
              {plan.badge && (
                <div className="absolute -top-3.5 right-6">
                  <Badge className="rounded-full bg-[#2f6bff] px-3.5 py-1 text-xs font-semibold text-white shadow-md">
                    <Sparkles className="mr-1 size-3" />
                    {plan.badge}
                  </Badge>
                </div>
              )}

              <div>
                {/* Plan Icon & Title */}
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-2xl",
                      plan.popular
                        ? "bg-[#2f6bff] text-white"
                        : "bg-[#2f6bff]/10 text-[#2f6bff]"
                    )}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h3 className="font-['Sora'] text-lg font-bold sm:text-xl">
                      {plan.name}
                    </h3>
                    <span className="text-xs font-medium text-muted-foreground">
                      {plan.delivery}
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {plan.tagline}
                </p>

                {/* Price Block */}
                <div className="mt-6 border-y border-border/70 py-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-muted-foreground">PKR</span>
                    <span className="font-['Sora'] text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {plan.pricePkr}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {plan.billingNote}
                  </p>
                </div>

                {/* Feature List */}
                <ul className="mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm text-foreground/90"
                    >
                      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                        <Check className="size-3 stroke-[2.5]" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA */}
              <div className="mt-8 pt-2">
                <Button
                  variant={plan.popular ? "hero" : "outline"}
                  size="lg"
                  asChild
                  className="w-full justify-center rounded-xl font-semibold"
                >
                  <Link to="/contact">
                    {plan.ctaText}
                    <ArrowRight className="ml-1.5 size-4" />
                  </Link>
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Local Transparency Footnote */}
      <div className="mt-8 rounded-2xl border border-border/70 bg-muted/30 px-5 py-4 text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
        <strong className="text-foreground">100% Ownership Guarantee:</strong> Your{" "}
        <code>.pk</code> / <code>.com</code> domain (~PKR 2,500–4,500/yr) and cloud
        hosting are registered directly under your own name and credentials — never
        locked with us. Easy milestone payments via{" "}
        <strong className="text-foreground">
          Bank Transfer (RAAST / IBFT), JazzCash, EasyPaisa, or SadaPay
        </strong>
        .
      </div>
    </Section>
  );
}