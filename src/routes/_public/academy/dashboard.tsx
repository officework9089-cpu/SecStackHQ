import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Code2,
  Database,
  Filter,
  GraduationCap,
  LogOut,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_public/academy/dashboard")({
  component: StudentDashboard,
});

type AcademyCourseRow = {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  category: string;
  icon: string | null;
  duration_minutes: number;
  total_questions: number;
  passing_percentage: number;
  is_active: boolean;
  academy_questions?: { count: number }[];
};

type ExamCardItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  questions: number;
  duration: number;
  passingPercentage: number;
  icon: LucideIcon;
  accent: string;
  badgeBg: string;
  glow: string;
};

type VisualTheme = {
  icon: LucideIcon;
  accent: string;
  badgeBg: string;
  glow: string;
};

const iconVisualThemes: Record<string, VisualTheme> = {
  code: {
    icon: Code2,
    accent: "text-blue-500",
    badgeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    glow: "group-hover:border-blue-500/40",
  },
  "code-2": {
    icon: Code2,
    accent: "text-blue-500",
    badgeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    glow: "group-hover:border-blue-500/40",
  },
  database: {
    icon: Database,
    accent: "text-cyan-500",
    badgeBg: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
    glow: "group-hover:border-cyan-500/40",
  },
  shield: {
    icon: ShieldCheck,
    accent: "text-emerald-500",
    badgeBg:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    glow: "group-hover:border-emerald-500/40",
  },
  "shield-check": {
    icon: ShieldCheck,
    accent: "text-emerald-500",
    badgeBg:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    glow: "group-hover:border-emerald-500/40",
  },
  brain: {
    icon: BrainCircuit,
    accent: "text-amber-500",
    badgeBg:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    glow: "group-hover:border-amber-500/40",
  },
  "book-open": {
    icon: BookOpen,
    accent: "text-primary",
    badgeBg: "bg-primary/10 text-primary border-primary/20",
    glow: "group-hover:border-primary/40",
  },
};

function getCourseTheme(iconName: string | null, category: string): VisualTheme {
  const normalizedIcon = (iconName ?? "").trim().toLowerCase();
  if (normalizedIcon && iconVisualThemes[normalizedIcon]) {
    return iconVisualThemes[normalizedIcon];
  }

  const normalizedCategory = category.trim().toLowerCase();
  if (normalizedCategory.includes("security")) return iconVisualThemes["shield"];
  if (normalizedCategory.includes("data")) return iconVisualThemes["database"];
  if (normalizedCategory.includes("dev") || normalizedCategory.includes("web")) {
    return iconVisualThemes["code"];
  }

  return iconVisualThemes["book-open"];
}

const quickLinks = [
  {
    to: "/academy/exams" as const,
    title: "My Exams",
    description: "Browse all assessments & schedules",
    icon: BookOpen,
  },
  {
    to: "/academy/results" as const,
    title: "My Results",
    description: "Inspect scores & past attempts",
    icon: Target,
  },
  {
    to: "/academy/certificates" as const,
    title: "Certificates",
    description: "Download verified credentials",
    icon: Award,
  },
] as const;

type StudentProfile = {
  id: string;
  full_name: string;
  email: string;
};

type ExamAttempt = {
  id: string;
  exam_id: string;
  exam_title: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  passed: boolean;
  time_taken_seconds: number;
  submitted_at: string;
};

function StudentDashboard() {
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [courses, setCourses] = useState<ExamCardItem[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);
  const courseDropdownRef = useRef<HTMLDivElement>(null);

  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(true);
  const [attemptsError, setAttemptsError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!courseDropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        courseDropdownRef.current &&
        !courseDropdownRef.current.contains(event.target as Node)
      ) {
        setCourseDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCourseDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [courseDropdownOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    await supabase.auth.signOut();
    setLoggingOut(false);
    setMenuOpen(false);
    await navigate({ to: "/academy/login" });
  }

  useEffect(() => {
    let active = true;

    async function loadStudent() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          if (active) {
            await navigate({ to: "/academy/login" });
          }
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("students")
          .select("id, full_name, email")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Student profile error:", profileError);
        }

        const studentName =
          profile?.full_name ||
          user.user_metadata?.["full_name"] ||
          user.email?.split("@")[0] ||
          "Student";

        if (active) {
          setStudent({
            id: user.id,
            full_name: studentName,
            email: profile?.email || user.email || "",
          });
        }
      } catch (error) {
        console.error("Dashboard authentication error:", error);

        if (active) {
          await navigate({ to: "/academy/login" });
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadStudent();

    return () => {
      active = false;
    };
  }, [navigate]);

  // Fetch active courses from public.academy_courses
  useEffect(() => {
    let active = true;

    async function loadCourses() {
      setCoursesLoading(true);
      setCoursesError("");

      const { data, error } = await supabase
        .from("academy_courses")
        .select(`
          id,
          course_id,
          title,
          description,
          category,
          icon,
          duration_minutes,
          total_questions,
          passing_percentage,
          is_active,
          academy_questions(count)
        `)
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (error) {
        console.error("Courses fetch error:", error);
        setCoursesError(error.message);
        setCourses([]);
      } else {
        const mappedCourses: ExamCardItem[] = (
          (data ?? []) as AcademyCourseRow[]
        ).map((course) => {
          const theme = getCourseTheme(course.icon, course.category);
          const actualQuestionCount = course.academy_questions?.[0]?.count;

          return {
            id: course.course_id,
            title: course.title,
            category: course.category,
            description:
              course.description?.trim() ||
              "Timed technical assessment covering core concepts and practical application.",
            questions:
              typeof actualQuestionCount === "number" && actualQuestionCount > 0
                ? actualQuestionCount
                : course.total_questions,
            duration: course.duration_minutes,
            passingPercentage: course.passing_percentage,
            icon: theme.icon,
            accent: theme.accent,
            badgeBg: theme.badgeBg,
            glow: theme.glow,
          };
        });

        setCourses(mappedCourses);
      }

      setCoursesLoading(false);
    }

    void loadCourses();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!student?.id) return;

    let active = true;

    async function loadAttempts() {
      setAttemptsLoading(true);
      setAttemptsError("");

      const { data, error } = await supabase
        .from("academy_attempts")
        .select(`
          id,
          exam_id,
          exam_title,
          total_questions,
          correct_answers,
          score_percentage,
          passed,
          time_taken_seconds,
          submitted_at
        `)
        .eq("student_id", student!.id)
        .order("submitted_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Exam results error:", error);
        setAttemptsError(error.message);
        setAttempts([]);
      } else {
        setAttempts((data ?? []) as ExamAttempt[]);
      }

      setAttemptsLoading(false);
    }

    void loadAttempts();

    return () => {
      active = false;
    };
  }, [student?.id]);

  const studentName = student?.full_name || "Student";
  const firstName = studentName.trim().split(/\s+/)[0] || "Student";

  const studentInitials = studentName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const averageScore = attempts.length
    ? Math.round(
        attempts.reduce(
          (total, attempt) => total + Number(attempt.score_percentage),
          0,
        ) / attempts.length,
      )
    : 0;

  const passedExams = attempts.filter((attempt) => attempt.passed).length;

  const selectedCourse =
    selectedCourseId === "all"
      ? null
      : courses.find((course) => course.id === selectedCourseId) ?? null;

  const filteredCourses = selectedCourse ? [selectedCourse] : courses;

  const stats = [
    {
      label: "Available Exams",
      value: coursesLoading ? "..." : String(courses.length).padStart(2, "0"),
      meta: coursesLoading
        ? "Loading courses..."
        : `${courses.length} active ${courses.length === 1 ? "track" : "tracks"}`,
      icon: BookOpen,
      iconStyle: "bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20",
    },
    {
      label: "Completed Exams",
      value: attemptsLoading ? "..." : String(attempts.length).padStart(2, "0"),
      meta: "Total submitted attempts",
      icon: CheckCircle2,
      iconStyle:
        "bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20",
    },
    {
      label: "Average Score",
      value: attemptsLoading
        ? "..."
        : attempts.length
          ? `${averageScore}%`
          : "—",
      meta: attempts.length ? "Across all attempts" : "No attempts yet",
      icon: Target,
      iconStyle: "bg-violet-500/10 text-violet-500 ring-1 ring-violet-500/20",
    },
    {
      label: "Passed Exams",
      value: attemptsLoading ? "..." : String(passedExams).padStart(2, "0"),
      meta: "Scores of 60% or higher",
      icon: Award,
      iconStyle: "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20",
    },
  ];

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto mb-3 size-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
          <p className="text-sm text-muted-foreground">
            Loading your student dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (!student) return null;

  return (
    <main className="relative min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Subtle ambient background accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[42rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[130px]" />
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link
            to="/academy"
            className="group inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight transition hover:text-primary"
          >
            <Logo />
          </Link>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open student account menu"
              className="group flex items-center gap-3 rounded-2xl border border-transparent p-1.5 text-left transition hover:border-border/80 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold leading-none">
                  {student.full_name}
                </p>
                <p className="mt-1 max-w-48 truncate text-[11px] text-muted-foreground">
                  {student.email}
                </p>
              </div>

              <div
                title={student.full_name}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-blue-600 text-xs font-bold uppercase text-white shadow-sm ring-2 ring-primary/20 transition group-hover:ring-primary/40"
              >
                {studentInitials || "S"}
              </div>

              <ChevronDown
                size={14}
                className={`hidden text-muted-foreground transition-transform duration-200 sm:block ${
                  menuOpen ? "rotate-180 text-foreground" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-border/80 bg-card p-1.5 text-foreground shadow-xl ring-1 ring-black/5"
              >
                <div className="border-b border-border/70 px-3 py-2.5">
                  <p className="truncate text-xs font-bold">
                    {student.full_name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {student.email}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      void navigate({ to: "/academy/exams" });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground/90 transition hover:bg-muted"
                  >
                    <BookOpen size={14} className="text-muted-foreground" />
                    My Assessments
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      void navigate({ to: "/academy/results" });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-foreground/90 transition hover:bg-muted"
                  >
                    <Award size={14} className="text-muted-foreground" />
                    Results &amp; Certificates
                  </button>
                </div>

                <div className="border-t border-border/70 pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                  >
                    <LogOut size={14} />
                    {loggingOut ? "Signing out..." : "Log out"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        {/* Page Heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles size={12} />
              Student Portal
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Track your readiness, complete timed assessments, and build verified credentials.
            </p>
          </div>

          <Link
            to="/academy/exams"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold transition hover:border-primary/40 hover:bg-accent"
          >
            All assessments
            <ArrowRight size={14} />
          </Link>
        </motion.div>

        {/* KPI / Metric Row */}
        <section
          aria-label="Student performance overview"
          className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06, duration: 0.35 }}
                className="group rounded-2xl border border-border/80 bg-card/90 p-5 shadow-xs transition hover:border-border hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {stat.label}
                  </span>
                  <div
                    className={`grid size-9 place-items-center rounded-xl ${stat.iconStyle}`}
                  >
                    <Icon size={17} />
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <p className="text-3xl font-extrabold tracking-tight">
                    {stat.value}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <TrendingUp size={12} className="text-primary/70" />
                    {stat.meta}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* Recent Exam Results */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Performance
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Recent exam results
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Review your submitted assessments and scores.
              </p>
            </div>

            <Link
              to="/academy/results"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:gap-2"
            >
              View all results
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-border/80 bg-card">
            {attemptsLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Loading your exam results...
              </div>
            ) : attemptsError ? (
              <div className="p-8 text-center">
                <p className="text-sm text-red-500">
                  Unable to load exam results.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {attemptsError}
                </p>
              </div>
            ) : attempts.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                  <BookOpen size={22} />
                </div>
                <h3 className="mt-4 font-bold">No completed exams yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Complete your first assessment to see your results here.
                </p>
                <Link
                  to="/academy/exams"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  Explore exams
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {attempts.slice(0, 5).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex flex-col gap-4 p-5 transition hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <GraduationCap size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold">
                          {attempt.exam_title}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {new Date(attempt.submitted_at).toLocaleDateString(
                            undefined,
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                          {" · "}
                          {attempt.correct_answers}/{attempt.total_questions} correct
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-right">
                        <p className="text-xl font-extrabold tabular-nums">
                          {Number(attempt.score_percentage)}%
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Assessment score
                        </p>
                      </div>

                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          attempt.passed
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
                        }`}
                      >
                        {attempt.passed ? "Passed" : "Not passed"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Hero Callout Banner */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.4 }}
          className="relative mt-7 overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-950 via-[#0d2247] to-indigo-950 p-6 text-white shadow-xl sm:p-8 lg:p-10"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-indigo-400/15 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-xs">
                <GraduationCap size={14} className="text-blue-300" />
                Skill Verification &amp; Practice
              </span>

              <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Ready to put your technical skills to the test?
              </h2>

              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
                Take structured, time-boxed assessments across core domains to
                pinpoint strengths, close knowledge gaps, and earn certificates.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                to="/academy/exams"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                Explore available exams
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Available Assessments Grid */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Assessments
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Available exams
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a course from the dropdown or review exam scope, question count, and time limit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Course Selector Dropdown */}
              <div ref={courseDropdownRef} className="relative">
                <button
                  type="button"
                  disabled={coursesLoading || courses.length === 0}
                  onClick={() => setCourseDropdownOpen((prev) => !prev)}
                  aria-expanded={courseDropdownOpen}
                  aria-haspopup="listbox"
                  aria-label="Select a course"
                  className="inline-flex min-w-56 items-center justify-between gap-2.5 rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-semibold text-foreground shadow-2xs transition hover:border-primary/40 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Filter size={13} className="shrink-0 text-primary" />
                    <span className="truncate">
                      {coursesLoading
                        ? "Loading courses..."
                        : selectedCourse
                          ? selectedCourse.title
                          : `All Courses (${courses.length})`}
                    </span>
                  </span>

                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-muted-foreground transition-transform duration-200 ${
                      courseDropdownOpen ? "rotate-180 text-foreground" : ""
                    }`}
                  />
                </button>

                {courseDropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute right-0 z-30 mt-2 w-72 origin-top-right overflow-hidden rounded-2xl border border-border/80 bg-white p-1.5 text-foreground shadow-xl ring-1 ring-black/5"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedCourseId === "all"}
                      onClick={() => {
                        setSelectedCourseId("all");
                        setCourseDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                        selectedCourseId === "all"
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-foreground/90 hover:bg-muted"
                      }`}
                    >
                      <span>All Courses ({courses.length})</span>
                      {selectedCourseId === "all" && <Check size={14} />}
                    </button>

                    <div className="my-1 border-t border-border/70" />

                    <div className="max-h-60 overflow-y-auto space-y-0.5">
                      {courses.map((course) => {
                        const CourseIcon = course.icon;
                        const isSelected = selectedCourseId === course.id;

                        return (
                          <button
                            key={course.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setSelectedCourseId(course.id);
                              setCourseDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                              isSelected
                                ? "bg-primary/10 font-semibold text-primary"
                                : "text-foreground/90 hover:bg-muted"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CourseIcon
                                size={14}
                                className={`shrink-0 ${course.accent}`}
                              />
                              <span className="truncate">{course.title}</span>
                            </span>

                            {isSelected && (
                              <Check size={14} className="shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/academy/exams"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition hover:gap-2 sm:text-sm"
              >
                View full catalog
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {coursesLoading ? (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {[0, 1].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-64 animate-pulse rounded-2xl border border-border/80 bg-card/70 p-6"
                />
              ))}
            </div>
          ) : coursesError ? (
            <div className="mt-5 rounded-2xl border border-red-500/20 bg-card p-8 text-center">
              <p className="text-sm font-semibold text-red-500">
                Unable to load courses from Supabase.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {coursesError}
              </p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-border/80 bg-card p-8 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <BookOpen size={22} />
              </div>
              <h3 className="mt-4 font-bold">No active courses available</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Check back soon for newly published assessments.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {filteredCourses.map((exam, index) => {
                const Icon = exam.icon;

                return (
                  <motion.article
                    key={exam.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + index * 0.06, duration: 0.35 }}
                    className={`group flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${exam.glow}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div
                          className={`grid size-11 shrink-0 place-items-center rounded-xl bg-muted/70 ring-1 ring-border ${exam.accent}`}
                        >
                          <Icon size={21} />
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Pass {exam.passingPercentage}%
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${exam.badgeBg}`}
                          >
                            Free
                          </span>
                        </div>
                      </div>

                      <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-primary">
                        {exam.category}
                      </p>
                      <h3 className="mt-1 text-lg font-bold tracking-tight">
                        {exam.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {exam.description}
                      </p>
                    </div>

                    <div className="mt-6">
                      <div className="flex items-center justify-between gap-4 border-t border-border/80 pt-4 text-xs font-medium text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen size={14} className="text-foreground/60" />
                          {exam.questions} Questions
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-foreground/60" />
                          {exam.duration} Minutes
                        </span>
                      </div>

                      <Link
                        to="/academy/exams/$examId"
                        params={{ examId: exam.id }}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm font-semibold transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                      >
                        View exam details
                        <ArrowRight
                          size={15}
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Navigation */}
        <section aria-label="Quick links" className="mt-10 grid gap-4 sm:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center gap-4 rounded-2xl border border-border/80 bg-card/80 p-4 transition hover:border-primary/40 hover:bg-card hover:shadow-xs"
              >
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                />
              </Link>
            );
          })}
        </section>

        {/* Footer */}
        <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <GraduationCap size={14} className="text-primary" />
            <span>SecStackHQ Academy</span>
          </div>
          <span>Develop · Secure · Grow</span>
        </footer>
      </div>
    </main>
  );
}