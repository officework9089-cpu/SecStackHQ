import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/common/Logo";

export const Route = createFileRoute("/_public/academy/register")({
  head: () => ({
    meta: [
      { title: "Create Student Account | SecStackHQ Academy" },
      {
        name: "description",
        content: "Create your free SecStackHQ Academy student account.",
      },
    ],
  }),
  component: AcademyRegisterPage,
});

function AcademyRegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the terms to continue.");
      return;
    }

    try {
      setIsLoading(true);

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/academy/dashboard`,
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      if (data.session) {
        await navigate({ to: "/academy/dashboard" });
        return;
      }

      setMessage(
        "Your account has been created. Please check your email and confirm your address before signing in."
      );

      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col justify-center overflow-x-hidden bg-background px-4 py-4 text-foreground transition-colors duration-300 sm:px-6 lg:h-dvh lg:overflow-hidden lg:px-8 lg:py-5">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-blue-600/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-violet-600/15 blur-[120px]" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col lg:h-full lg:max-h-[820px]">
        {/* Top bar (Mobile + Desktop back navigation) */}
        <div className="mb-3 flex shrink-0 items-center justify-between lg:mb-4">
          <a
            href="/academy"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white sm:text-sm border border-transparent hover:border-slate-400/20 rounded-lg px-2 py-1.5 backdrop-blur-2xl"
          >
            <ArrowLeft size={15} />
            Back to Academy
          </a>

          {/* Compact mobile brand mark */}
          <a href="/academy" className="inline-flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500 text-white">
              <Logo/>
            </div>
            <span className="text-sm font-black text-tracking-wide">
              SECSTACK<span className="text-blue-400">HQ</span>
            </span>
          </a>
        </div>

        {/* Main Card Container */}
        <div className="grid flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:rounded-3xl lg:grid-cols-2">
          {/* Left promotional panel (Desktop only) */}
          <section className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-gradient-to-br from-blue-950 via-[#111b35] to-[#17112e] p-8 lg:flex xl:p-10">
            <div className="absolute -right-20 top-16 h-64 w-64 rounded-full border border-blue-400/10" />
            <div className="absolute -right-10 top-28 h-44 w-44 rounded-full border border-blue-400/10" />
            <div className="absolute bottom-0 left-0 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />

            {/* Brand Logo */}
            <div className="relative shrink-0">
              <a href="/academy" className="inline-flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-500/30">
                  <Logo  />
                </div>
                <div>
                  <p className="text-base font-black text-white text-tracking-wide">
                    SECSTACK<span className="text-blue-400">HQ</span>
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-blue-300">
                    Academy
                  </p>
                </div>
              </a>
            </div>

            {/* Value Proposition */}
            <div className="relative my-auto py-4">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3.5 py-1.5 text-[11px] font-semibold text-blue-300">
                <Zap size={11} />
                YOUR LEARNING JOURNEY STARTS HERE
              </div>

              <h1 className="text-3xl text-white font-black leading-[1.15] xl:text-4xl">
                Learn skills.
                <br />
                <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                  Prove your ability.
                </span>
                <br />
                Grow your future.
              </h1>

              <p className="mt-3.5 max-w-md text-sm leading-relaxed text-slate-300">
                Build your technical knowledge through skills assessments,
                track your progress, and earn Academy achievement certificates.
              </p>

              <div className="mt-6 space-y-3.5">
                {[
                  {
                    icon: BookOpen,
                    title: "Technical skill assessments",
                    text: "Explore tests across multiple technology domains.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Achievement certificates",
                    text: "Showcase your completed Academy assessments.",
                  },
                  {
                    icon: CheckCircle2,
                    title: "Student progress dashboard",
                    text: "Keep track of your results and learning journey.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <div className="shrink-0 rounded-lg border border-blue-400/20 bg-blue-400/10 p-2 text-blue-300">
                      <item.icon size={17} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="relative shrink-0 text-[11px] text-slate-500">
              © {new Date().getFullYear()} SecStackHQ Academy. Learn. Assess. Grow.
            </p>
          </section>

          {/* Registration Form Panel (Mobile-First) */}
          <section className="flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-6 xl:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mx-auto w-full max-w-md"
            >
              {/* Form Header */}
              <div className="mb-4 sm:mb-5">
                <div className="mb-2 inline-flex rounded-full border border-blue-400/20 bg-blue-400/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-blue-300 sm:text-xs">
                  FREE STUDENT REGISTRATION
                </div>

                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Create your account
                </h2>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                  Join SecStackHQ Academy and start demonstrating your skills.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-3.5">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <UserRound
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                </div>

                {/* Password Fields: Stacked on mobile, 2-column on sm+ to save vertical space */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1 block text-xs font-medium text-slate-300"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <LockKeyhole
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 8 chars"
                        className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-9 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-1 block text-xs font-medium text-slate-300"
                    >
                      Confirm password
                    </label>
                    <div className="relative">
                      <LockKeyhole
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter"
                        className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-9 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        aria-label={
                          showConfirmPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Terms Checkbox */}
                <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 text-xs leading-relaxed text-slate-400">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-blue-500"
                  />
                  <span>
                    I agree to the Academy terms and understand that
                    achievement certificates represent completion of
                    SecStackHQ Academy assessments.
                  </span>
                </label>

                {/* Validation / Feedback Alerts */}
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2 text-xs text-red-300"
                  >
                    {error}
                  </div>
                )}

                {message && (
                  <div
                    role="status"
                    className="rounded-xl border border-blue-500/20 bg-blue-500/10 px-3.5 py-2 text-xs leading-5 text-blue-200"
                  >
                    {message}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Creating account..." : "Create student account"}
                  {!isLoading && (
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>
              </form>

              {/* Divider & Login Link */}
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] font-medium tracking-wider text-slate-500">
                  ALREADY REGISTERED?
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <p className="text-center text-xs text-slate-400 sm:text-sm">
                Already have an account?{" "}
                <a
                  href="/academy/login"
                  className="font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  Sign in
                </a>
              </p>
            </motion.div>
          </section>
        </div>
      </div>
    </main>
  );
}