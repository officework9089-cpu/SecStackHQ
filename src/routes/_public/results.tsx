import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronDown,
  Clock3,
  Crown,
  Loader2,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import bgimg from "@/assets/result.jpeg";
import darkBg from "@/assets/result_dark.jpeg";
import { scrollToSection } from "@/hooks/use-active-section";

export const Route = createFileRoute("/_public/results")({
  head: () => ({
    meta: [
      { title: "Academy Leaderboard — SecStackHQ" },
      {
        name: "description",
        content:
          "Explore the top 10 students across every SecStackHQ Academy skills assessment.",
      },
    ],
  }),
  component: AcademyResultsPage,
});

type AcademyCourse = {
  course_id: string;
  title: string;
};

type StudentAttempt = {
  student_id: string;
  exam_id: string;
  exam_title: string;
  correct_answers: number;
  total_questions: number;
  score_percentage: number;
  time_taken_seconds: number;
  passed: boolean;
  submitted_at: string;
};

type LeaderboardEntry = {
  course_id: string;
  course_title: string;
  rank_position: number;
  student_name: string;
  correct_answers: number;
  total_questions: number;
  score_percentage: number;
  time_taken_seconds: number;
  passed: boolean;
  submitted_at: string;
};

type CourseLeaderboard = {
  course_id: string;
  course_title: string;
  students: LeaderboardEntry[];
};

function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

function getRankLabel(rank: number) {
  if (rank === 1) return "1st";
  if (rank === 2) return "2nd";
  if (rank === 3) return "3rd";
  return `${rank}th`;
}

function getInitials(name: string | null) {
  if (!name) return "S";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function PodiumCard({
  student,
  isCenter = false,
}: {
  student: LeaderboardEntry;
  isCenter?: boolean;
}) {
  const rank = student.rank_position;

  const styles =
    rank === 1
      ? {
        ring: "border-amber-500/40 bg-gradient-to-b from-amber-500/10 via-card to-card shadow-amber-500/10",
        avatar:
          "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-2 ring-amber-500/40",
        badge: "bg-amber-500 text-white shadow-sm shadow-amber-500/30",
        icon: <Crown className="size-4 text-amber-500" />,
        label: "Champion",
      }
      : rank === 2
        ? {
          ring: "border-slate-400/40 bg-gradient-to-b from-slate-400/10 via-card to-card shadow-slate-500/5",
          avatar:
            "bg-slate-400/15 text-slate-600 dark:text-slate-300 ring-2 ring-slate-400/40",
          badge: "bg-slate-500 text-white",
          icon: <Medal className="size-4 text-slate-400" />,
          label: "Runner-up",
        }
        : {
          ring: "border-orange-500/35 bg-gradient-to-b from-orange-500/10 via-card to-card shadow-orange-500/5",
          avatar:
            "bg-orange-500/15 text-orange-600 dark:text-orange-400 ring-2 ring-orange-500/35",
          badge: "bg-orange-600 text-white",
          icon: <Medal className="size-4 text-orange-500" />,
          label: "3rd Place",
        };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: rank * 0.06 }}
      className={`relative flex flex-col items-center rounded-2xl border p-4 text-center shadow-lg transition-transform hover:-translate-y-1 sm:p-6 ${styles.ring} ${isCenter ? "md:-mt-4 md:pb-8" : ""
        }`}
    >
      <div
        className={`mb-4 grid size-14 place-items-center rounded-2xl text-base font-extrabold sm:size-16 sm:text-lg ${styles.avatar}`}
      >
        {getInitials(student.student_name)}
      </div>

      <span
        className={`-mt-7 mb-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${styles.badge}`}
      >
        {getRankLabel(rank)}
      </span>

      <h3 className="line-clamp-1 max-w-full font-['Sora'] text-base font-bold sm:text-lg">
        {student.student_name}
      </h3>

      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {styles.icon}
        {styles.label}
      </p>

      <div className="mt-4 w-full rounded-xl border border-border/60 bg-background/60 px-3 py-2.5">
        <p className="font-['Sora'] text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
          {Number(student.score_percentage).toFixed(2)}%
        </p>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-muted-foreground">
          <span>
            {student.correct_answers}/{student.total_questions} correct
          </span>
          <span className="size-1 rounded-full bg-border" />
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3" />
            {formatDuration(student.time_taken_seconds)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function LeaderboardTable({ students }: { students: LeaderboardEntry[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      {/* Desktop Header */}
      <div className="hidden grid-cols-[80px_minmax(0,1fr)_160px_130px_130px] gap-4 border-b border-border/70 bg-muted/40 px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:grid">
        <span>Rank</span>
        <span>Student</span>
        <span>Score</span>
        <span>Duration</span>
        <span className="text-right">Status</span>
      </div>

      {/* Tablet Header */}
      <div className="hidden grid-cols-[64px_minmax(0,1fr)_140px_110px] gap-3 border-b border-border/70 bg-muted/40 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:grid md:hidden">
        <span>Rank</span>
        <span>Student</span>
        <span>Score</span>
        <span className="text-right">Duration</span>
      </div>

      <div className="divide-y divide-border/60">
        {students.map((student) => {
          const rank = student.rank_position;
          const isTopThree = rank <= 3;

          return (
            <div
              key={`${student.course_id}-${rank}`}
              className={`group grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-muted/35 sm:grid-cols-[64px_minmax(0,1fr)_140px_110px] sm:px-5 sm:py-4 md:grid-cols-[80px_minmax(0,1fr)_160px_130px_130px] md:gap-4 md:px-6 ${rank === 1 ? "bg-amber-500/4" : ""
                }`}
            >
              {/* Rank */}
              <div className="flex items-center gap-2">
                {rank === 1 ? (
                  <Crown className="size-5 shrink-0 text-amber-500" />
                ) : rank === 2 ? (
                  <Medal className="size-5 shrink-0 text-slate-400" />
                ) : rank === 3 ? (
                  <Medal className="size-5 shrink-0 text-orange-500" />
                ) : (
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                    {rank}
                  </span>
                )}
                <span className="hidden text-xs font-semibold text-muted-foreground sm:inline">
                  {getRankLabel(rank)}
                </span>
              </div>

              {/* Student */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div
                  className={`grid size-9 shrink-0 place-items-center rounded-xl text-[11px] font-extrabold transition-transform group-hover:scale-105 sm:size-10 sm:text-xs ${rank === 1
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : rank === 2
                      ? "bg-slate-400/15 text-slate-600 dark:text-slate-300"
                      : rank === 3
                        ? "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                        : "bg-primary/10 text-primary"
                    }`}
                >
                  {getInitials(student.student_name)}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {student.student_name}
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground sm:hidden">
                    <Clock3 className="size-3 shrink-0" />
                    <span className="tabular-nums">
                      {formatDuration(student.time_taken_seconds)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Score */}
              <div className="text-right sm:text-left">
                <div className="flex flex-col items-end sm:flex-row sm:items-baseline sm:justify-start sm:gap-1.5">
                  <span className="text-sm font-extrabold tabular-nums">
                    {Number(student.score_percentage).toFixed(2)}%
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    ({student.correct_answers}/{student.total_questions})
                  </span>
                </div>
                <div className="mt-1.5 hidden h-1.5 w-24 overflow-hidden rounded-full bg-muted sm:block md:w-28">
                  <div
                    className={`h-full rounded-full ${rank === 1
                      ? "bg-amber-500"
                      : rank <= 3
                        ? "bg-primary"
                        : "bg-primary/60"
                      }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, student.score_percentage))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Duration */}
              <div className="hidden text-right text-sm font-medium text-muted-foreground sm:block md:text-left">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock3 className="size-3.5 opacity-70" />
                  {formatDuration(student.time_taken_seconds)}
                </span>
              </div>

              {/* Status */}
              <div className="hidden justify-end md:flex">
                {isTopThree ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${rank === 1
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : rank === 2
                        ? "bg-slate-400/15 text-slate-600 dark:text-slate-300"
                        : "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                      }`}
                  >
                    <Award className="size-3.5" />
                    {rank === 1
                      ? "Champion"
                      : rank === 2
                        ? "Runner-up"
                        : "3rd Place"}
                  </span>
                ) : (
                  <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    Top 10
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AcademyResultsPage() {
  const [leaderboards, setLeaderboards] = useState<CourseLeaderboard[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reduceMotion = useReducedMotion();
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
    () => document.documentElement.classList.contains("dark") ? "dark" : "light",
  );

  useEffect(() => {
    const updateTheme = () => {
      setResolvedTheme(
        document.documentElement.classList.contains("dark") ? "dark" : "light",
      );
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const heroBackground = resolvedTheme === "dark" ? darkBg : bgimg;

  async function loadLeaderboard() {
    setLoading(true);
    setError("");

    try {
      // 1. Fetch all active Academy courses
      const { data: coursesData, error: coursesError } = await supabase
        .from("academy_courses")
        .select("course_id, title")
        .eq("is_active", true)
        .order("title", { ascending: true });

      if (coursesError) throw coursesError;

      const courses = (coursesData ?? []) as AcademyCourse[];

      if (courses.length === 0) {
        setLeaderboards([]);
        setSelectedCourseId("");
        return;
      }

      // 2. Fetch all recorded assessment attempts
      const { data: attemptsData, error: attemptsError } = await supabase
        .from("academy_attempts")
        .select(`
          student_id,
          exam_id,
          exam_title,
          correct_answers,
          total_questions,
          score_percentage,
          time_taken_seconds,
          passed,
          submitted_at
        `);

      if (attemptsError) throw attemptsError;

      const attempts = (attemptsData ?? []) as StudentAttempt[];

      // 3. Get unique student IDs
      const studentIds = [
        ...new Set(attempts.map((attempt) => attempt.student_id)),
      ];

      // 4. Fetch student names
      let studentsMap = new Map<string, string>();

      if (studentIds.length > 0) {
        const { data: studentsData, error: studentsError } = await supabase
          .from("students")
          .select("id, full_name")
          .in("id", studentIds);

        if (studentsError) throw studentsError;

        studentsMap = new Map(
          (studentsData ?? []).map((student) => [
            student.id,
            student.full_name || "Student",
          ]),
        );
      }

      // 5. Build a separate leaderboard for every course
      const results: CourseLeaderboard[] = courses.map((course) => {
        const courseAttempts = attempts
          .filter((attempt) => attempt.exam_id === course.course_id)
          .map((attempt) => ({
            ...attempt,
            student_name: studentsMap.get(attempt.student_id) || "Student",
          }));

        // 6. Sort by score, correct answers, duration and submission date
        courseAttempts.sort((a, b) => {
          if (b.score_percentage !== a.score_percentage) {
            return b.score_percentage - a.score_percentage;
          }
          if (b.correct_answers !== a.correct_answers) {
            return b.correct_answers - a.correct_answers;
          }
          if (a.time_taken_seconds !== b.time_taken_seconds) {
            return a.time_taken_seconds - b.time_taken_seconds;
          }
          return (
            new Date(a.submitted_at).getTime() -
            new Date(b.submitted_at).getTime()
          );
        });

        // 7. Keep only the Top 10
        const topTen = courseAttempts.slice(0, 10);

        return {
          course_id: course.course_id,
          course_title: course.title,
          students: topTen.map((attempt, index) => ({
            course_id: course.course_id,
            course_title: course.title,
            rank_position: index + 1,
            student_name: attempt.student_name,
            correct_answers: attempt.correct_answers,
            total_questions: attempt.total_questions,
            score_percentage: attempt.score_percentage,
            time_taken_seconds: attempt.time_taken_seconds,
            passed: attempt.passed,
            submitted_at: attempt.submitted_at,
          })),
        };
      });

      setLeaderboards(results);
      setSelectedCourseId((prev) =>
        prev && results.some((r) => r.course_id === prev)
          ? prev
          : (results[0]?.course_id ?? ""),
      );
    } catch (err) {
      console.error("Leaderboard loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load Academy results.",
      );
      setLeaderboards([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLeaderboard();
  }, []);

  const totalStudents = leaderboards.reduce(
    (total, course) => total + course.students.length,
    0,
  );

  const activeCourse = leaderboards.find(
    (course) => course.course_id === selectedCourseId,
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      {/* Hero */}
      <section className="relative flex  items-center justify-center overflow-hidden border-b border-border/70 sm:min-h-screen">
        <AnimatePresence initial={false}>
          <motion.img
            key={heroBackground}
            src={heroBackground}
            alt=""
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.45 }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Theme-aware readability overlays */}
        <div
          className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${resolvedTheme === "dark"
            ? "bg-[#050816]/55"
            : "bg-white/35"
            }`}
        />

        {/* <div
          className={`pointer-events-none absolute inset-0 ${resolvedTheme === "dark"
            ? "bg-gradient-to-b from-[#050816]/65 via-[#050816]/35 to-background"
            : "bg-gradient-to-b from-white/65 via-white/30 to-background"
            }`}
        /> */}
        {/* Readability scrim */}
        {/* <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/80 via-background/65 to-background" /> */}

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-20 pt-24 sm:px-6 sm:pb-24 sm:pt-32 lg:px-8">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-lg shadow-primary/10 sm:size-14">
              <Trophy className="size-6 sm:size-7" />
            </div>

            <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary sm:mt-5 sm:px-3.5 sm:text-[11px]">
              <Sparkles className="size-3.5" />
              SecStackHQ Academy
            </span>

            <h1 className="mt-4 font-['Sora'] text-3xl font-extrabold tracking-tight sm:mt-5 sm:text-5xl lg:text-6xl">
              Hall of{" "}
              <span className="bg-linear-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Achievers.
              </span>
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
              Celebrating the students who put their technical knowledge to the
              test. Select a track below to view its top 10 performers.
            </p>

            {/* Compact Stats & Refresh */}
            <div className="mt-7 inline-flex w-full max-w-md flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-border/80 bg-card/85 p-1.5 shadow-sm backdrop-blur-sm sm:mt-8 sm:w-auto sm:max-w-none sm:gap-2">
              <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs sm:px-4 sm:text-sm">
                <BookOpen className="size-4 text-primary" />
                <span className="font-bold tabular-nums">
                  {leaderboards.length}
                </span>
                <span className="text-muted-foreground">Tracks</span>
              </div>

              <div className="hidden h-5 w-px bg-border sm:block" />

              <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs sm:px-4 sm:text-sm">
                <Users className="size-4 text-primary" />
                <span className="font-bold tabular-nums">{totalStudents}</span>
                <span className="text-muted-foreground">Ranked</span>
              </div>

              <div className="hidden h-5 w-px bg-border sm:block" />

              <button
                type="button"
                onClick={() => void loadLeaderboard()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-muted/70 px-3.5 py-2 text-xs font-semibold transition hover:bg-primary/10 hover:text-primary disabled:opacity-50 sm:px-4 sm:text-sm"
              >
                <RefreshCw
                  className={`size-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </motion.div>
        </div>

        <motion.button
          type="button"
          onClick={() => scrollToSection("leaderboard")}
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Scroll to leaderboard section"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduceMotion ? 0 : 0.8 }}
        >
          <span>Scroll</span>
          {!reduceMotion && (
            <motion.span
              animate={{ y: [0, 6, 0] }}
              transition={{
                duration: 1.6,
                repeat: Infinity,
              }}
            >
              <ChevronDown className="size-5" />
            </motion.span>
          )}
        </motion.button>
      </section>

      {/* Main Content */}
      <section
        id="leaderboard"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        {loading ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-medium">
              Loading Academy leaderboards...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center sm:p-10">
            <p className="text-sm font-semibold text-red-500 sm:text-base">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadLeaderboard()}
              className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Try again
            </button>
          </div>
        ) : leaderboards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center sm:p-12">
            <Trophy className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-4 font-['Sora'] text-lg font-bold">
              No learning tracks available
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Active Academy courses will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Category Selector — horizontally scrollable on mobile, wrapping on sm+ */}
            <div className="-mx-4 mb-8 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mb-10 sm:overflow-visible sm:px-0 sm:pb-0">
              <div className="flex w-max flex-nowrap items-center gap-2 sm:w-auto sm:flex-wrap">
                {leaderboards.map((course) => {
                  const isActive = course.course_id === selectedCourseId;
                  return (
                    <button
                      key={course.course_id}
                      type="button"
                      onClick={() => setSelectedCourseId(course.course_id)}
                      className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="activeCoursePill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 -z-10 rounded-full bg-primary shadow-md shadow-primary/25"
                        />
                      )}
                      <span>{course.course_title}</span>
                      <span
                        className={`rounded - full px - 1.5 py - 0.5 text - [10px] font - bold tabular - nums ${isActive
                          ? "bg-primary-foreground/15 text-primary-foreground border border-primary-foreground/20"
                          : "bg-muted text-muted-foreground"
                          }`}
                      >
                        {course.students.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Track Leaderboard */}
            <AnimatePresence mode="wait">
              {activeCourse && (
                <motion.div
                  key={activeCourse.course_id}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                        <Trophy className="size-3.5" />
                        Academy Rankings
                      </div>
                      <h2 className="mt-1.5 font-['Sora'] text-xl font-extrabold sm:text-3xl">
                        {activeCourse.course_title}
                      </h2>
                    </div>

                    <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground sm:px-3.5 sm:py-1.5">
                      Top {Math.min(activeCourse.students.length, 10) || 10}{" "}
                      Students
                    </span>
                  </div>

                  {activeCourse.students.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card/50 px-5 py-14 text-center sm:px-6 sm:py-16">
                      <Users className="mx-auto size-10 text-muted-foreground/70" />
                      <h3 className="mt-4 font-['Sora'] text-lg font-bold">
                        No students ranked yet
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
                        Be the first to complete the{" "}
                        <span className="font-semibold text-foreground">
                          {activeCourse.course_title}
                        </span>{" "}
                        assessment and claim the #1 spot.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Top 3 Podium (shown when 3+ students are ranked) */}
                      {activeCourse.students.length >= 3 && (
                        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3 md:items-end">
                          <div className="order-2 md:order-1">
                            <PodiumCard student={activeCourse.students[1]!} />
                          </div>
                          <div className="order-1 md:order-2">
                            <PodiumCard
                              student={activeCourse.students[0]!}
                              isCenter
                            />
                          </div>
                          <div className="order-3">
                            <PodiumCard student={activeCourse.students[2]!} />
                          </div>
                        </div>
                      )}

                      {/* Full / Remaining Table */}
                      <LeaderboardTable
                        students={
                          activeCourse.students.length >= 3
                            ? activeCourse.students.slice(3)
                            : activeCourse.students
                        }
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* CTA Banner */}
        <div className="relative mt-12 overflow-hidden rounded-3xl border border-primary/20 bg-linear-to-br from-primary/10 via-card to-primary/5 px-5 py-9 text-center sm:mt-16 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
              <Trophy className="size-6" />
            </div>
            <h2 className="mt-4 font-['Sora'] text-xl font-extrabold sm:text-3xl">
              Your name could be here.
            </h2>
            <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Take a free skills assessment, challenge yourself, and earn your
              place among the top students at SecStackHQ Academy.
            </p>
            <Link
              to="/academy"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto"
            >
              Explore assessments
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <p className="mt-6 px-2 text-center text-xs text-muted-foreground">
          Rankings are based on recorded assessment scores and completion times.
          Student names are displayed publicly on this leaderboard.
        </p>
      </section>
    </main>
  );
}