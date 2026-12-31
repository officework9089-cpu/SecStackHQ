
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
  Target,
  Trophy,
  FileCheck2,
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

      try {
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
              "id, exam_id, exam_title, total_questions, correct_answers, score_percentage, time_taken_seconds, passed, submitted_at"
            )
            .eq("student_id", userId)
            .order("submitted_at", { ascending: false }),
        ]);

        if (!active) return;

        if (studentError || resultError) {
          setError(
            studentError?.message ||
            resultError?.message ||
            "Unable to load your academic records."
          );
          return;
        }

        setStudent({
          id: userId,
          full_name:
            studentData?.full_name ||
            authData.user.user_metadata?.["full_name"] ||
            "Student",
          email: studentData?.email || authData.user.email || "",
        });

        const attempts = (resultData ?? []) as ExamResult[];

        setResults(attempts);

        const firstPassed = attempts.find((attempt) => attempt.passed);
        setSelectedCertificate(firstPassed ?? null);
      } catch (err) {
        console.error("Results loading error:", err);

        if (active) {
          setError("Something went wrong while loading your academic records.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadResults();

    return () => {
      active = false;
    };
  }, [navigate]);

  const passedResults = results.filter((result) => result.passed);
  const failedResults = results.filter((result) => !result.passed);

  const averageScore = results.length
    ? Math.round(
      results.reduce(
        (sum, result) => sum + Number(result.score_percentage),
        0
      ) / results.length
    )
    : 0;

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatDuration(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  }

  function handleSelectCertificate(result: ExamResult) {
    setSelectedCertificate(result);

    requestAnimationFrame(() => {
      document
        .getElementById("certificate-preview")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    });
  }

  function downloadCertificate() {
    if (!selectedCertificate?.passed) return;
    window.print();
  }

  const certificateReference = selectedCertificate
    ? `SSHQ-${selectedCertificate.id.slice(0, 8).toUpperCase()}`
    : "";

  const summaryStats = [
    {
      title: "Total Attempts",
      value: results.length.toString().padStart(2, "0"),
      meta: "Submitted assessments",
      icon: BookOpen,
      color: "text-blue-500",
      background: "bg-blue-500/10",
    },
    {
      title: "Passed Exams",
      value: passedResults.length.toString().padStart(2, "0"),
      meta: "Successful assessments",
      icon: CheckCircle2,
      color: "text-emerald-500",
      background: "bg-emerald-500/10",
    },
    {
      title: "Certificates",
      value: passedResults.length.toString().padStart(2, "0"),
      meta: "Achievements unlocked",
      icon: Award,
      color: "text-amber-500",
      background: "bg-amber-500/10",
    },
    {
      title: "Average Score",
      value: results.length ? `${averageScore}%` : "—",
      meta: "Across all attempts",
      icon: Target,
      color: "text-violet-500",
      background: "bg-violet-500/10",
    },
  ];

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
        <div className="flex flex-col items-center text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Loader2 size={26} className="animate-spin" />
          </div>
          <p className="mt-4 text-sm font-semibold">
            Loading your academic records
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Preparing your results and certificates...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-7 text-center shadow-xl sm:p-9">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-500/10 text-red-500">
            <XCircle size={27} />
          </div>

          <h1 className="mt-5 text-xl font-extrabold">
            Unable to load results
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {error}
          </p>

          <Link
            to="/academy/dashboard"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground transition-colors duration-300">

      {/* Print Styles */}
      <style>
        {`
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          @media print {
            html, body {
              background: #ffffff !important;
              color: #111827 !important;
              print-color-adjust: exact !important;
              -webkit-print-color-adjust: exact !important;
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
              top: 0 !important;
              left: 0 !important;
              width: 100% !important;
              min-height: 180mm !important;
              margin: 0 !important;
              padding: 12mm !important;
              border: 4px double #1d4ed8 !important;
              border-radius: 0 !important;
              background: #ffffff !important;
              box-shadow: none !important;
              break-inside: avoid !important;
            }

            .no-print {
              display: none !important;
            }
          }
        `}
      </style>

      {/* Ambient Background */}
      <div className="no-print pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[38rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute right-0 top-[45%] size-72 rounded-full bg-blue-500/5 blur-[110px]" />
      </div>

      {/* Navigation */}
      <header className="no-print sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">

          <Link
            to="/academy/dashboard"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm"
          >
            <ArrowLeft size={16} />
            <span className="hidden xs:inline">Dashboard</span>
            <span className="xs:hidden">Back</span>
          </Link>

          <Link
            to="/academy"
            className="flex min-w-0 items-center gap-2"
          >
            <Logo />
            <span className="hidden truncate text-sm font-extrabold tracking-tight sm:block sm:text-base">
              Academy
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 sm:px-3">
            <div className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-primary to-blue-600 text-[10px] font-bold text-white">
              {(student?.full_name?.[0] ?? "S").toUpperCase()}
            </div>

            <span className="hidden max-w-28 truncate text-xs font-semibold sm:block">
              {student?.full_name}
            </span>
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:px-10">

        {/* Page Hero */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="no-print relative overflow-hidden rounded-3xl border border-primary/15 bg-card p-5 shadow-sm sm:p-8 lg:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary sm:text-xs">
                <Sparkles size={13} />
                Student Achievement Center
              </div>

              <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                Results &amp; Certificates
              </h1>

              <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm sm:leading-6">
                Track your learning progress, analyze assessment performance,
                and showcase your verified SecStackHQ Academy achievements.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck size={15} />
                  Academic Records
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                  <FileCheck2 size={15} />
                  Digital Credentials
                </div>
              </div>
            </div>

            <div className="flex w-full items-center gap-3 rounded-2xl border border-border/80 bg-background/80 p-3.5 sm:p-4 lg:w-auto lg:min-w-64">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-blue-600 text-base font-extrabold text-white shadow-lg shadow-primary/20">
                {(student?.full_name?.[0] ?? "S").toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Student Account
                </p>
                <p className="mt-1 truncate text-sm font-bold">
                  {student?.full_name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {student?.email}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Performance Overview */}
        <section className="no-print mt-6 sm:mt-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                Overview
              </p>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                Your performance
              </h2>
            </div>

            <TrendingUp size={19} className="text-primary" />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {summaryStats.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06, duration: 0.35 }}
                  className="group min-w-0 rounded-2xl border border-border/80 bg-card p-3.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className={`grid size-9 shrink-0 place-items-center rounded-xl ${item.background} ${item.color} sm:size-10`}>
                      <Icon size={18} />
                    </div>

                    <TrendingUp
                      size={14}
                      className="text-muted-foreground/50"
                    />
                  </div>

                  <p className="mt-4 text-2xl font-black tracking-tight tabular-nums sm:text-3xl">
                    {item.value}
                  </p>

                  <p className="mt-1 truncate text-xs font-bold sm:text-sm">
                    {item.title}
                  </p>

                  <p className="mt-1 hidden text-[11px] text-muted-foreground sm:block">
                    {item.meta}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Achievement Progress */}
        <section className="no-print mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Assessment success
                </p>
                <h3 className="mt-1 text-lg font-extrabold">
                  Pass rate
                </h3>
              </div>

              <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <Trophy size={20} />
              </div>
            </div>

            <div className="mt-5 flex items-end justify-between">
              <p className="text-3xl font-black tabular-nums">
                {results.length
                  ? Math.round((passedResults.length / results.length) * 100)
                  : 0}
                <span className="text-lg text-muted-foreground">%</span>
              </p>

              <p className="text-xs text-muted-foreground">
                {passedResults.length} of {results.length} passed
              </p>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${results.length
                      ? (passedResults.length / results.length) * 100
                      : 0
                    }%`,
                }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Learning journey
                </p>
                <h3 className="mt-1 text-lg font-extrabold">
                  Achievement status
                </h3>
              </div>

              <div className="grid size-10 place-items-center rounded-xl bg-amber-500/10 text-amber-500">
                <Award size={20} />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex-1 rounded-xl bg-emerald-500/10 p-3">
                <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {passedResults.length}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-muted-foreground sm:text-xs">
                  Certificates earned
                </p>
              </div>

              <div className="flex-1 rounded-xl bg-red-500/10 p-3">
                <p className="text-xl font-black text-red-500">
                  {failedResults.length}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-muted-foreground sm:text-xs">
                  Retakes available
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Assessment History */}
        <section
          className="no-print mt-9 sm:mt-12"
          aria-label="Assessment history"
        >
          <div className="mb-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                Performance Log
              </p>

              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Assessment history
              </h2>

              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Your complete submitted assessment records.
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-[10px] font-semibold text-muted-foreground sm:text-xs">
              {results.length} Records
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            {results.length === 0 ? (
              <div className="px-5 py-14 text-center sm:px-8">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <BookOpen size={25} />
                </div>

                <h3 className="mt-4 text-base font-extrabold sm:text-lg">
                  Your journey starts here
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  You have not completed any assessments yet. Start your first
                  assessment and your performance records will appear here.
                </p>

                <Link
                  to="/academy/exams"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
                >
                  Explore assessments
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <>
                {/* Mobile Results Cards */}
                <div className="divide-y divide-border/70 md:hidden">
                  {results.map((result, index) => {
                    const isSelected =
                      selectedCertificate?.id === result.id;

                    return (
                      <motion.article
                        key={result.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        className={`p-4 transition-colors ${isSelected ? "bg-primary/5" : "hover:bg-muted/20"
                          }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                              <GraduationCap size={19} />
                            </div>

                            <div className="min-w-0">
                              <h3 className="text-sm font-bold leading-snug">
                                {result.exam_title}
                              </h3>

                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {formatDate(result.submitted_at)}
                              </p>
                            </div>
                          </div>

                          {result.passed ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 size={12} />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/10 px-2 py-1 text-[10px] font-bold text-red-500">
                              <XCircle size={12} />
                              Failed
                            </span>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-2">
                          <div className="rounded-xl bg-muted/60 p-2.5">
                            <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Score
                            </p>
                            <p className="mt-1 text-base font-black tabular-nums">
                              {Number(result.score_percentage)}%
                            </p>
                          </div>

                          <div className="rounded-xl bg-muted/60 p-2.5">
                            <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Accuracy
                            </p>
                            <p className="mt-1 text-base font-black tabular-nums">
                              {result.correct_answers}/{result.total_questions}
                            </p>
                          </div>

                          <div className="rounded-xl bg-muted/60 p-2.5">
                            <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Duration
                            </p>
                            <p className="mt-1 text-sm font-bold tabular-nums">
                              {formatDuration(result.time_taken_seconds)}
                            </p>
                          </div>
                        </div>

                        {result.passed && (
                          <button
                            type="button"
                            onClick={() => handleSelectCertificate(result)}
                            className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${isSelected
                                ? "border-primary/20 bg-primary/10 text-primary"
                                : "border-border bg-background hover:border-primary/40 hover:text-primary"
                              }`}
                          >
                            <Eye size={14} />
                            {isSelected
                              ? "Selected certificate"
                              : "View certificate"}
                          </button>
                        )}
                      </motion.article>
                    );
                  })}
                </div>

                {/* Desktop / Tablet Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="border-b border-border bg-muted/50 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-5 py-4">Assessment</th>
                        <th className="px-5 py-4">Score</th>
                        <th className="px-5 py-4">Accuracy</th>
                        <th className="px-5 py-4">Duration</th>
                        <th className="px-5 py-4">Date</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4 text-right">Certificate</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border/70">
                      {results.map((result) => {
                        const isSelected =
                          selectedCertificate?.id === result.id;

                        return (
                          <tr
                            key={result.id}
                            className={`transition-colors ${isSelected
                                ? "bg-primary/5"
                                : "hover:bg-muted/30"
                              }`}
                          >
                            <td className="max-w-64 px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                  <BookOpen size={16} />
                                </div>
                                <span className="truncate font-bold">
                                  {result.exam_title}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4 font-black tabular-nums">
                              {Number(result.score_percentage)}%
                            </td>

                            <td className="px-5 py-4 text-muted-foreground tabular-nums">
                              {result.correct_answers}/{result.total_questions}
                            </td>

                            <td className="px-5 py-4 text-muted-foreground">
                              {formatDuration(result.time_taken_seconds)}
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                              {formatDate(result.submitted_at)}
                            </td>

                            <td className="px-5 py-4">
                              {result.passed ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 size={13} />
                                  Passed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-bold text-red-500">
                                  <XCircle size={13} />
                                  Failed
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-4 text-right">
                              {result.passed ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectCertificate(result)
                                  }
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${isSelected
                                      ? "bg-primary text-primary-foreground"
                                      : "border border-border bg-background hover:border-primary hover:text-primary"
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
        <section
          id="certificate-preview"
          className="mt-10 scroll-mt-24 sm:mt-14"
        >
          <div className="no-print mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                Verified Achievement
              </p>

              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Your certificates
              </h2>

              <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Preview and download your official SecStackHQ Academy
                certificate for each successfully passed assessment.
              </p>
            </div>

            {selectedCertificate && (
              <button
                type="button"
                onClick={downloadCertificate}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto sm:text-sm"
              >
                <Download size={16} />
                Download Certificate
              </button>
            )}
          </div>

          {/* Certificate Selector */}
          {passedResults.length > 1 && (
            <div className="no-print mb-5 flex gap-2 overflow-x-auto pb-2">
              {passedResults.map((passed) => {
                const active = selectedCertificate?.id === passed.id;

                return (
                  <button
                    key={passed.id}
                    type="button"
                    onClick={() => handleSelectCertificate(passed)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${active
                        ? "border-primary/30 bg-primary/10 text-primary"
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
            <div className="no-print rounded-3xl border border-dashed border-border bg-card/60 px-5 py-14 text-center sm:px-8">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-500/10 text-amber-500">
                <Award size={27} />
              </div>

              <h3 className="mt-4 text-lg font-extrabold">
                Your first certificate is waiting
              </h3>

              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Successfully pass an Academy assessment to unlock your
                Certificate of Achievement and build your professional
                learning portfolio.
              </p>

              <Link
                to="/academy/exams"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
              >
                Browse assessments
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <motion.div
              key={selectedCertificate.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="certificate-print relative mx-auto w-full max-w-[1122px] aspect-[297/210] overflow-hidden rounded-lg border-[3px] border-double border-blue-700 bg-white text-slate-900 shadow-xl sm:rounded-xl sm:border-[5px]"
            >
              {/* Decorative background */}
              <div className="pointer-events-none absolute -right-[8%] -top-[15%] aspect-square w-[28%] rounded-full border-[clamp(10px,2.5vw,28px)] border-blue-50" />
              <div className="pointer-events-none absolute -bottom-[18%] -left-[8%] aspect-square w-[28%] rounded-full border-[clamp(10px,2.5vw,28px)] border-blue-50" />

              <div className="absolute left-0 top-0 h-[1.2%] w-full bg-gradient-to-r from-blue-900 via-blue-500 to-blue-900" />

              {/* Inner certificate content */}
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-between overflow-hidden px-[5%] py-[4%] text-center">
                {/* Brand and heading */}
                <div className="flex w-full flex-col items-center">
                  <div className="mb-[1%] flex items-center justify-center">
                    <div className="scale-[0.65] origin-center sm:scale-75 md:scale-90 lg:scale-100">
                      <Logo />
                    </div>
                  </div>

                  <p className="text-[clamp(6px,1vw,12px)] font-bold uppercase tracking-[0.3em] text-blue-700">
                    SecStackHQ Academy
                  </p>

                  <div className="mt-[1.5%] h-[3px] w-[9%] rounded-full bg-blue-700" />

                  <h2 className="mt-[2%] font-serif text-[clamp(15px,3.2vw,42px)] font-black leading-tight tracking-tight text-slate-900">
                    Certificate of Achievement
                  </h2>

                  <p className="mt-[1.5%] text-[clamp(6px,0.95vw,12px)] font-semibold uppercase tracking-[0.2em] text-slate-500">
                    This certificate is proudly presented to
                  </p>

                  <h3 className="mt-[1.5%] max-w-full break-words border-b-2 border-blue-200 px-[3%] pb-[1%] text-[clamp(14px,2.8vw,36px)] font-bold leading-tight text-blue-900">
                    {student?.full_name || "Student"}
                  </h3>

                  <p className="mt-[1.5%] max-w-2xl text-[clamp(7px,1vw,13px)] leading-relaxed text-slate-600">
                    In recognition of successfully completing the SecStackHQ Academy
                    skills assessment in
                  </p>

                  <h4 className="mt-[1%] max-w-full break-words text-[clamp(11px,1.9vw,24px)] font-extrabold leading-snug text-slate-900">
                    {selectedCertificate.exam_title}
                  </h4>
                </div>

                {/* Performance metrics */}
                <div className="my-[2%] grid w-full max-w-[75%] grid-cols-3 gap-[2%]">
                  <div className="flex flex-col justify-center rounded-md border border-blue-100 bg-blue-50 px-1 py-[2%] sm:rounded-lg">
                    <p className="text-[clamp(5px,0.8vw,10px)] font-bold uppercase tracking-wider text-slate-500">
                      Assessment Score
                    </p>
                    <p className="mt-1 text-[clamp(12px,2vw,25px)] font-black text-blue-800">
                      {Math.round(Number(selectedCertificate.score_percentage) || 0)}%
                    </p>
                  </div>

                  <div className="flex flex-col justify-center rounded-md border border-blue-100 bg-blue-50 px-1 py-[2%] sm:rounded-lg">
                    <p className="text-[clamp(5px,0.8vw,10px)] font-bold uppercase tracking-wider text-slate-500">
                      Correct Answers
                    </p>
                    <p className="mt-1 text-[clamp(12px,2vw,25px)] font-black text-blue-800">
                      {selectedCertificate.correct_answers}/
                      {selectedCertificate.total_questions}
                    </p>
                  </div>

                  <div className="flex flex-col justify-center rounded-md border border-blue-100 bg-blue-50 px-1 py-[2%] sm:rounded-lg">
                    <p className="text-[clamp(5px,0.8vw,10px)] font-bold uppercase tracking-wider text-slate-500">
                      Result
                    </p>
                    <p className="mt-1 text-[clamp(11px,1.8vw,22px)] font-black text-emerald-700">
                      PASSED
                    </p>
                  </div>
                </div>

                {/* Achievement description */}
                <p className="max-w-2xl text-[clamp(6px,0.85vw,11px)] leading-relaxed text-slate-600">
                  This certificate recognizes the learner's achievement in the above
                  Academy assessment. It represents an educational assessment result
                  issued by SecStackHQ Academy.
                </p>

                {/* Footer */}
                <div className="mt-[2%] grid w-full grid-cols-3 items-end gap-[3%] border-t border-blue-100 pt-[2.5%]">
                  <div className="min-w-0 text-left">
                    <p className="text-[clamp(5px,0.8vw,10px)] font-bold uppercase tracking-wider text-slate-500">
                      Date of Achievement
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-[clamp(6px,0.95vw,12px)] font-bold text-slate-800">
                      <CalendarDays className="size-[1em] shrink-0 text-blue-700" />
                      <span>{formatDate(selectedCertificate.submitted_at)}</span>
                    </p>
                  </div>

                  <div className="text-center">
                    <div className="mx-auto mb-1 flex size-[clamp(22px,4vw,48px)] items-center justify-center rounded-full border-2 border-blue-700 text-blue-800">
                      <ShieldCheck className="size-[65%]" />
                    </div>

                    <p className="text-[clamp(5px,0.8vw,10px)] font-black uppercase tracking-wider text-blue-800">
                      SecStackHQ Academy
                    </p>

                    <p className="mt-1 text-[clamp(5px,0.7vw,9px)] text-slate-500">
                      Learn. Test. Prove Your Skills.
                    </p>
                  </div>

                  <div className="min-w-0 text-right">
                    <p className="text-[clamp(5px,0.8vw,10px)] font-bold uppercase tracking-wider text-slate-500">
                      Certificate Reference
                    </p>

                    <p className="mt-1 break-all font-mono text-[clamp(6px,0.9vw,11px)] font-bold text-slate-800">
                      {certificateReference}
                    </p>
                  </div>
                </div>

                <p className="mt-[1.5%] text-[clamp(5px,0.7vw,9px)] font-semibold tracking-[0.15em] text-slate-400">
                  SECSTACKHQ.COM · ACADEMY ACHIEVEMENT RECORD
                </p>
              </div>
            </motion.div>
          )}
        </section>

        {/* Bottom CTA */}
        <section className="no-print mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#102650] to-indigo-950 p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold text-blue-200">
                <Sparkles size={12} />
                Keep growing
              </div>

              <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">
                Ready for your next challenge?
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Continue learning, attempt new assessments, and expand your
                collection of verified achievements.
              </p>
            </div>

            <Link
              to="/academy/exams"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-slate-950 transition hover:-translate-y-0.5 hover:bg-blue-50 sm:text-sm"
            >
              Explore exams
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="no-print mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-center text-[10px] text-muted-foreground sm:flex-row sm:text-xs">
          <div className="flex items-center gap-2">
            <GraduationCap size={15} className="text-primary" />
            <span className="font-semibold">SecStackHQ Academy</span>
          </div>

          <span>
            © {new Date().getFullYear()} · Develop · Secure · Grow
          </span>
        </footer>
      </div>
    </main>
  );
}
