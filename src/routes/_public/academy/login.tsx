import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { supabase } from "@/lib/supabase";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/common/Logo";

export const Route = createFileRoute("/_public/academy/login")({
  component: AcademyLoginPage,
});

function AcademyLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setIsLoading(true);

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

      if (loginError) {
        throw loginError;
      }

      if (!data.session) {
        setError("Login could not be completed. Please try again.");
        return;
      }

      await navigate({ to: "/academy/dashboard" });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col justify-center overflow-x-hidden bg-background px-4 py-4 text-foreground transition-colors duration-300 sm:px-6 lg:h-dvh lg:overflow-hidden lg:px-8 lg:py-5">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-80 w-80 rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -right-40 bottom-10 h-80 w-80 rounded-full bg-blue-500/10 blur-[130px]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-col lg:h-full lg:max-h-[820px]">
        {/* Top bar (Mobile + Desktop back navigation) */}
        <div className="mb-3 flex shrink-0 items-center justify-between lg:mb-4">
          <Link
            to="/academy"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-primary sm:text-sm backdrop-blur-2xl border border-transparent hover:border-primary/20 rounded-lg px-2 py-1.5"
           >
            <ArrowLeft size={15} />
            Back to Academy
          </Link>

          {/* Compact mobile brand mark */}
          <Link to="/academy" className="inline-flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Logo />
            </div>
            <span className="text-sm font-bold tracking-wide">SECSTACKHQ</span>
          </Link>
        </div>

        {/* Main Card Container */}
        <div className="grid flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:rounded-3xl lg:grid-cols-2">
          {/* Left promotional panel (Desktop only) */}
          <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#07152f] via-[#102b57] to-[#123f78] p-8 text-white lg:flex xl:p-10">
            <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-white/10" />
            <div className="absolute right-12 top-1/3 h-40 w-40 rounded-full bg-blue-400/20 blur-3xl" />

            {/* Brand Logo */}
            <div className="relative z-10 flex shrink-0 items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <Logo />
              </div>
              <div>
                <p className="text-base font-bold tracking-wide">SECSTACKHQ</p>
                <p className="text-[11px] tracking-[0.2em] text-blue-200">
                  ACADEMY
                </p>
              </div>
            </div>

            {/* Value Proposition */}
            <div className="relative z-10 my-auto py-4">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-blue-100">
                <Sparkles size={13} />
                Welcome back, learner
              </div>

              <h1 className="max-w-md text-3xl font-bold leading-[1.15] xl:text-4xl">
                Continue your journey.
                <span className="mt-1.5 block text-blue-300">
                  Keep growing.
                </span>
              </h1>

              <p className="mt-3.5 max-w-md text-sm leading-relaxed text-blue-100/75">
                Sign in to access your assessments, monitor your learning
                progress, view your results, and celebrate your achievements.
              </p>

              <div className="mt-6 space-y-3.5">
                {[
                  {
                    icon: BookOpen,
                    title: "Continue learning",
                    description: "Access your Academy learning journey.",
                  },
                  {
                    icon: Zap,
                    title: "Track your progress",
                    description: "Review assessments and performance.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Your achievements",
                    description: "Access your earned certificates.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <item.icon size={18} className="text-blue-200" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-blue-100/65">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="relative z-10 shrink-0 text-[11px] text-blue-100/50">
              DEVELOP • SECURE • GROW
            </p>
          </div>

          {/* Login Form Panel (Mobile-First) */}
          <div className="flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-6 xl:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mx-auto w-full max-w-md"
            >
              {/* Form Header */}
              <div className="mb-5">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <LockKeyhole size={20} />
                </div>

                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Welcome back
                </h2>

                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  Sign in to your student account to continue learning.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-xs font-medium sm:text-sm"
                  >
                    Email address
                  </label>

                  <div className="relative">
                    <Mail
                      size={17}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-xs font-medium sm:text-sm"
                    >
                      Password
                    </label>
                  </div>

                  <div className="relative">
                    <LockKeyhole
                      size={17}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-11 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Feedback */}
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400"
                  >
                    {error}
                  </div>
                )}

                {message && (
                  <div
                    role="status"
                    className="rounded-xl border border-primary/20 bg-primary/10 px-3.5 py-2.5 text-xs text-foreground"
                  >
                    {message}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Signing in..." : "Sign in"}
                  {!isLoading && (
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] font-medium tracking-wider text-muted-foreground">
                  NEW TO THE ACADEMY?
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Link
                to="/academy/register"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:bg-primary/5"
              >
                Create student account
                <ArrowRight size={16} />
              </Link>

              <p className="mt-4 text-center text-[11px] leading-4 text-muted-foreground">
                By continuing, you agree to use SecStackHQ Academy responsibly
                and follow its learning guidelines.
              </p>
            </motion.div>
          </div>
        </div>

        <p className="mt-2.5 shrink-0 text-center text-[11px] text-muted-foreground lg:mt-3">
          © {new Date().getFullYear()} SecStackHQ Academy. All rights reserved.
        </p>
      </div>
    </main>
  );
}