import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { Logo } from "@/components/common/Logo";

export const Route = createFileRoute("/_public/academy/results")({
  component: ResultsAndCertificatesPage,
});

type Student = {
  id: string;
  full_name: string;
  email: string;
};

type ExamResult = {
  id: string;
  exam_id: string;
  exam_title: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  time_taken_seconds: number;
  passed: boolean;
  submitted_at: string;
};

function ResultsAndCertificatesPage() {
  const navigate = useNavigate();

  const [student, setStudent] = useState<Student | null>(null);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [selectedCertificate, setSelectedCertificate] =
    useState<ExamResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadResults() {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        await navigate({ to: "/academy/login" });
        return;
      }

      const userId = authData.user.id;

      const [
        { data: studentData, error: studentError },
        { data: resultData, error: resultError },
      ] = await Promise.all([
        supabase
          .from("students")
          .select("id, full_name, email")
          .eq("id", userId)
          .maybeSingle(),

        supabase
          .from("academy_attempts")
          .select(
            "id, exam_id, exam_title, total_questions, correct_answers, score_percentage, time_taken_seconds, passed, submitted_at",
          )
          .eq("student_id", userId)
          .order("submitted_at", { ascending: false }),
      ]);

      if (!active) return;

      if (studentError || resultError) {
        setError(
          studentError?.message ||
            resultError?.message ||
            "Unable to load your academic records.",
        );
        setLoading(false);
        return;
      }

      const profile: Student = {
        id: userId,
        full_name:
          studentData?.full_name ||
          authData.user.user_metadata?.["full_name"] ||
          "Student",
        email: studentData?.email || authData.user.email || "",
      };

      const attempts = (resultData ?? []) as ExamResult[];

      setStudent(profile);
      setResults(attempts);

      const firstPassed = attempts.find((attempt) => attempt.passed);
      setSelectedCertificate(firstPassed ?? null);

      setLoading(false);
    }

    void loadResults();

    return () => {
      active = false;
    };
  }, [navigate]);

  const passedResults = results.filter((result) => result.passed);

  const averageScore = results.length
    ? Math.round(
        results.reduce(
          (sum, result) => sum + Number(result.score_percentage),
          0,
        ) / results.length,
      )
    : 0;

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function formatDuration(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  }

  function downloadCertificate() {
    if (!selectedCertificate || !selectedCertificate.passed) return;

    window.print();
  }

  function handleSelectCertificate(result: ExamResult) {
    setSelectedCertificate(result);
    document
      .getElementById("certificate-preview")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const certificateReference = selectedCertificate
    ? `SSHQ-${selectedCertificate.id.slice(0, 8).toUpperCase()}`
    : "";

  const summaryStats = [
    {
      title: "Total attempts",
      value: results.length.toString().padStart(2, "0"),
      meta: results.length === 1 ? "1 exam taken" : `${results.length} exams taken`,
      icon: BookOpen,
      iconStyle: "bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20",
    },
    {
      title: "Passed assessments",
      value: passedResults.length.toString().padStart(2, "0"),
      meta: "60% pass threshold",
      icon: CheckCircle2,
      iconStyle:
        "bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20",
    },
    {
      title: "Certificates earned",
      value: passedResults.length.toString().padStart(2, "0"),
      meta: "Verified credentials",
      icon: Award,
      iconStyle: "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20",
    },
    {
      title: "Average score",
      value: results.length ? `${averageScore}%` : "—",
      meta: results.length ? "Across all attempts" : "No attempts yet",
      icon: GraduationCap,
      iconStyle: "bg-violet-500/10 text-violet-500 ring-1 ring-violet-500/20",
    },
  ] as const;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-card px-5 py-4 shadow-sm">
          <Loader2 size={18} className="animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">
            Loading your results and certificates...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-3xl border border-border/80 bg-card p-8 text-center shadow-xl">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-500/10 text-red-500 ring-1 ring-red-500/20">
            <XCircle size={28} />
          </div>
          <h1 className="mt-4 text-xl font-extrabold tracking-tight">
            Unable to load your results
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {error}
          </p>
          <Link
            to="/academy/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen bg-background text-foreground transition-colors duration-300">
      <style>
        {`
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          @media print {
            body {
              background: white !important;
              color: #111827 !important;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }

            body * {
              visibility: hidden !important;
            }

            .certificate-print,
            .certificate-print * {
              visibility: visible !important;
            }

            .certificate-print {
              position: absolute !important;
              inset: 0 !important;
              width: 100% !important;
              min-height: 180mm !important;
              margin: 0 !important;
              padding: 12mm !important;
              border: 4px double #1d4ed8 !important;
              border-radius: 0 !important;
              background: white !important;
              box-shadow: none !important;
              break-inside: avoid;
            }

            .no-print {
              display: none !important;
            }
          }
        `}
      </style>

      {/* Ambient background glow */}
      <div className="no-print pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[130px]" />
      </div>

      {/* Sticky Top Navigation */}
      <header className="no-print sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link
            to="/academy/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-transparent px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition hover:border-border hover:bg-card hover:text-foreground sm:text-sm"
          >
            <ArrowLeft size={15} />
            <span>Student Dashboard</span>
          </Link>

          
            <Link
            to="/academy"
            className="inline-flex items-center gap-2 text-xs font-semibold text-foreground/80 transition hover:text-primary sm:text-sm"
          >
              <Logo/>
            <span className="hidden xs:inline sm:inline font-display truncate text-sm font-bold sm:text-xl"> Academy</span>
          </Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        {/* Page Heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="no-print flex flex-col justify-between gap-5 border-b border-border/80 pb-8 lg:flex-row lg:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles size={12} />
              Academic Records
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Results &amp; Certificates
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Review your assessment history, inspect performance metrics, and
              download official certificates for passed courses.
            </p>
          </div>

          <div className="flex w-fit items-center gap-3.5 rounded-2xl border border-border/80 bg-card/90 px-4 py-3 shadow-2xs">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-blue-600 text-sm font-bold text-white ring-2 ring-primary/20">
              {(student?.full_name?.[0] ?? "S").toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">
                {student?.full_name}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {student?.email}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Summary Cards */}
        <section
          aria-label="Academic summary"
          className="no-print mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {summaryStats.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06, duration: 0.35 }}
                className="rounded-2xl border border-border/80 bg-card/90 p-5 shadow-2xs transition hover:border-border hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {item.title}
                  </span>
                  <div
                    className={`grid size-9 place-items-center rounded-xl ${item.iconStyle}`}
                  >
                    <Icon size={17} />
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <p className="text-3xl font-extrabold tabular-nums tracking-tight">
                    {item.value}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <TrendingUp size={12} className="text-primary/70" />
                    {item.meta}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* Assessment History */}
        <section className="no-print mt-10" aria-label="Assessment history">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Performance Log
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Assessment history
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                All submitted course assessments tied to your student profile.
              </p>
            </div>

            {results.length > 0 && (
              <span className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                {results.length} {results.length === 1 ? "record" : "records"}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
            {results.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                  <BookOpen size={22} />
                </div>
                <h3 className="mt-4 text-base font-bold sm:text-lg">
                  No results recorded yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Complete an assessment to view your score breakdown and
                  unlock certificates.
                </p>
                <Link
                  to="/academy/exams"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  Explore assessments
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <>
                {/* Mobile Card List (< md) */}
                <div className="divide-y divide-border/80 md:hidden">
                  {results.map((result) => {
                    const isSelected = selectedCertificate?.id === result.id;

                    return (
                      <div
                        key={result.id}
                        className={`p-4 transition ${
                          isSelected ? "bg-primary/5" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-bold leading-snug">
                            {result.exam_title}
                          </h3>
                          {result.passed ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 size={12} />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                              <XCircle size={12} />
                              Not passed
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                          <span className="font-bold text-foreground tabular-nums">
                            {Number(result.score_percentage)}% (
                            {result.correct_answers}/{result.total_questions})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock3 size={12} />
                            {formatDuration(result.time_taken_seconds)}
                          </span>
                          <span>{formatDate(result.submitted_at)}</span>
                        </div>

                        {result.passed && (
                          <div className="mt-3 pt-2.5 border-t border-border/60">
                            <button
                              type="button"
                              onClick={() => handleSelectCertificate(result)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                            >
                              <Eye size={13} />
                              {isSelected
                                ? "Viewing certificate below"
                                : "View certificate"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border/80 bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-5 py-3.5">Course</th>
                        <th className="px-5 py-3.5">Score</th>
                        <th className="px-5 py-3.5">Accuracy</th>
                        <th className="px-5 py-3.5">Duration</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Certificate</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border/80">
                      {results.map((result) => {
                        const isSelected = selectedCertificate?.id === result.id;

                        return (
                          <tr
                            key={result.id}
                            className={`transition-colors ${
                              isSelected
                                ? "bg-primary/5"
                                : "hover:bg-muted/30"
                            }`}
                          >
                            <td className="px-5 py-4 font-semibold">
                              {result.exam_title}
                            </td>

                            <td className="px-5 py-4 font-extrabold tabular-nums">
                              {Number(result.score_percentage)}%
                            </td>

                            <td className="px-5 py-4 text-muted-foreground tabular-nums">
                              {result.correct_answers}/{result.total_questions}
                            </td>

                            <td className="px-5 py-4 text-muted-foreground tabular-nums">
                              {formatDuration(result.time_taken_seconds)}
                            </td>

                            <td className="px-5 py-4 text-muted-foreground">
                              {formatDate(result.submitted_at)}
                            </td>

                            <td className="px-5 py-4">
                              {result.passed ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 size={13} />
                                  Passed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400">
                                  <XCircle size={13} />
                                  Not passed
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-4 text-right">
                              {result.passed ? (
                                <button
                                  type="button"
                                  onClick={() => handleSelectCertificate(result)}
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    isSelected
                                      ? "bg-primary text-primary-foreground"
                                      : "border border-border bg-background text-foreground hover:border-primary hover:text-primary"
                                  }`}
                                >
                                  <Eye size={13} />
                                  {isSelected ? "Selected" : "View"}
                                </button>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  Not eligible
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Certificate Section */}
        <section id="certificate-preview" className="mt-12 scroll-mt-24">
          <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Verified Credential
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Academy certificate
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Select any passed assessment above to preview or print its
                certificate.
              </p>
            </div>

            {selectedCertificate && (
              <button
                type="button"
                onClick={downloadCertificate}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/20 transition hover:bg-primary/90"
              >
                <Download size={16} />
                Download certificate PDF
              </button>
            )}
          </div>

          {/* Quick Certificate Selector Pills when multiple passed exams exist */}
          {passedResults.length > 1 && (
            <div className="no-print mb-5 flex flex-wrap gap-2">
              {passedResults.map((passed) => {
                const active = selectedCertificate?.id === passed.id;
                return (
                  <button
                    key={passed.id}
                    type="button"
                    onClick={() => setSelectedCertificate(passed)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <Award size={14} />
                    {passed.exam_title}
                  </button>
                );
              })}
            </div>
          )}

          {!selectedCertificate ? (
            <div className="no-print rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Award size={24} />
              </div>
              <h3 className="mt-4 text-base font-bold sm:text-lg">
                No certificate available yet
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Pass an Academy assessment with a score of at least 60% to
                unlock your official Certificate of Achievement.
              </p>
              <Link
                to="/academy/exams"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
              >
                Browse assessments
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="certificate-print relative overflow-hidden rounded-3xl border-4 border-double border-blue-700 bg-white p-6 text-slate-900 shadow-xl sm:p-12">
              {/* Certificate decorative elements */}
              <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border-[25px] border-blue-50" />
              <div className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full border-[25px] border-blue-50" />

              <div className="relative z-10">
                {/* Brand */}
                <div className="flex flex-col items-center text-center">
                  <div className="mb-5 flex items-center justify-center">
                    <Logo />
                  </div>

                  <p className="text-xs font-bold uppercase tracking-[0.35em] text-blue-700">
                    SecStackHQ Academy
                  </p>

                  <div className="mt-5 h-1 w-24 rounded-full bg-blue-700" />

                  <h2 className="mt-7 font-serif text-3xl font-bold tracking-wide text-slate-900 sm:text-5xl">
                    Certificate of Achievement
                  </h2>

                  <p className="mt-4 text-xs uppercase tracking-[0.25em] text-slate-500 sm:text-sm">
                    This certificate is proudly presented to
                  </p>

                  <h3 className="mt-5 border-b-2 border-blue-200 px-6 pb-3 text-2xl font-bold text-blue-900 sm:px-8 sm:text-4xl">
                    {student?.full_name}
                  </h3>

                  <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                    In recognition of successfully completing the SecStackHQ
                    Academy skills assessment in
                  </p>

                  <h4 className="mt-4 max-w-3xl text-xl font-extrabold text-slate-900 sm:text-3xl">
                    {selectedCertificate.exam_title}
                  </h4>

                  <div className="my-8 grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-slate-500">
                        Assessment score
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-blue-800 sm:text-3xl">
                        {Number(selectedCertificate.score_percentage)}%
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-slate-500">
                        Correct answers
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-blue-800 sm:text-3xl">
                        {selectedCertificate.correct_answers}/
                        {selectedCertificate.total_questions}
                      </p>
                    </div>

                    <div className="col-span-2 rounded-xl border border-blue-100 bg-blue-50 p-4 sm:col-span-1">
                      <p className="text-[11px] uppercase tracking-wider text-slate-500">
                        Result
                      </p>
                      <p className="mt-2 text-xl font-extrabold text-emerald-700">
                        PASSED
                      </p>
                    </div>
                  </div>

                  <p className="max-w-2xl text-xs leading-6 text-slate-600 sm:text-sm sm:leading-7">
                    This certificate recognizes the learner&apos;s achievement in
                    the above Academy assessment. It represents an educational
                    assessment result issued by SecStackHQ Academy.
                  </p>

                  {/* Issue details */}
                  <div className="mt-10 flex w-full flex-col justify-between gap-8 border-t border-blue-100 pt-6 sm:flex-row sm:items-end">
                    <div className="text-left">
                      <p className="text-xs uppercase tracking-wider text-slate-500">
                        Date of achievement
                      </p>
                      <p className="mt-2 flex items-center gap-2 font-semibold text-slate-800">
                        <CalendarDays size={16} className="text-blue-700" />
                        {formatDate(selectedCertificate.submitted_at)}
                      </p>
                    </div>

                    <div className="text-center">
                      <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full border-2 border-blue-700 text-blue-800">
                        <ShieldCheck size={30} />
                      </div>
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                        SecStackHQ Academy
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Learn. Assess. Grow.
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs uppercase tracking-wider text-slate-500">
                        Certificate reference
                      </p>
                      <p className="mt-2 font-mono text-sm font-bold text-slate-800">
                        {certificateReference}
                      </p>
                    </div>
                  </div>

                  <p className="mt-8 text-[10px] tracking-wide text-slate-400">
                    SECSTACKHQ.COM · ACADEMY ACHIEVEMENT RECORD
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="no-print mt-12 flex flex-col items-center justify-between gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <GraduationCap size={14} className="text-primary" />
            <span>SecStackHQ Academy</span>
          </div>
          <span>© {new Date().getFullYear()} · Learn · Assess · Grow</span>
        </footer>
      </div>
    </main>
  );
}