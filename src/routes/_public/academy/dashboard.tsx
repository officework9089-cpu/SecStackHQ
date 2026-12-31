
import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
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
  Trophy,
  Activity,
  Menu,
  X,
  CalendarDays,
  Zap,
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

const iconVisualThemes: Record<string, VisualTheme> = {
  code: {
    icon: Code2,
    accent: "text-blue-500",
    badgeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    glow: "hover:border-blue-500/40",
  },
  "code-2": {
    icon: Code2,
    accent: "text-blue-500",
    badgeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    glow: "hover:border-blue-500/40",
  },
  database: {
    icon: Database,
    accent: "text-cyan-500",
    badgeBg: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
    glow: "hover:border-cyan-500/40",
  },
  shield: {
    icon: ShieldCheck,
    accent: "text-emerald-500",
    badgeBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    glow: "hover:border-emerald-500/40",
  },
  "shield-check": {
    icon: ShieldCheck,
    accent: "text-emerald-500",
    badgeBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    glow: "hover:border-emerald-500/40",
  },
  brain: {
    icon: BrainCircuit,
    accent: "text-amber-500",
    badgeBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    glow: "hover:border-amber-500/40",
  },
  "book-open": {
    icon: BookOpen,
    accent: "text-primary",
    badgeBg: "bg-primary/10 text-primary border-primary/20",
    glow: "hover:border-primary/40",
  },
};

function getCourseTheme(
  iconName: string | null,
  category: string,
): VisualTheme {
  const normalizedIcon = (iconName ?? "").trim().toLowerCase();

  if (normalizedIcon && iconVisualThemes[normalizedIcon]) {
    return iconVisualThemes[normalizedIcon];
  }

  const normalizedCategory = category.trim().toLowerCase();

  if (normalizedCategory.includes("security")) {
    return iconVisualThemes.shield!;
  }

  if (normalizedCategory.includes("data")) {
    return iconVisualThemes.database!;
  }

  if (
    normalizedCategory.includes("dev") ||
    normalizedCategory.includes("web")
  ) {
    return iconVisualThemes.code!;
  }

  if (
    normalizedCategory.includes("artificial") ||
    normalizedCategory.includes("intelligence") ||
    normalizedCategory.includes("ai")
  ) {
    return iconVisualThemes.brain!;
  }

  return iconVisualThemes["book-open"]!;
}

const quickLinks = [
  {
    to: "/academy/exams" as const,
    title: "My Exams",
    description: "Browse assessments and available courses",
    icon: BookOpen,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    to: "/academy/results" as const,
    title: "My Results",
    description: "Track your scores and past attempts",
    icon: Target,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  {
    to: "/academy/certificates" as const,
    title: "Certificates",
    description: "Access your verified credentials",
    icon: Award,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
] as const;

function StudentDashboard() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [courses, setCourses] = useState<ExamCardItem[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");

  const [selectedCourseId, setSelectedCourseId] = useState("all");
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);

  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(true);
  const [attemptsError, setAttemptsError] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const courseDropdownRef = useRef<HTMLDivElement>(null);

  const animation = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.08 },
      };

  // Close account menu when clicking outside.
  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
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

  // Close course dropdown when clicking outside.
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

  // Student logout.
  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    setLoggingOut(false);

    if (error) {
      console.error("Logout error:", error);
      return;
    }

    setMenuOpen(false);
    setMobileMenuOpen(false);

    await navigate({ to: "/academy/login" });
  }

  // Load authenticated student.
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

  // Load active courses from Supabase.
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
              typeof actualQuestionCount === "number" &&
              actualQuestionCount > 0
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

  // Load student exam attempts.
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
        .eq("student_id", student.id)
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

  // Student information.
  const studentName = student?.full_name || "Student";

  const firstName =
    studentName.trim().split(/\s+/)[0] || "Student";

  const studentInitials = studentName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  // Performance calculations.
  const averageScore = attempts.length
    ? Math.round(
        attempts.reduce(
          (total, attempt) =>
            total + Number(attempt.score_percentage),
          0,
        ) / attempts.length,
      )
    : 0;

  const passedExams = attempts.filter(
    (attempt) => attempt.passed,
  ).length;

  const selectedCourse =
    selectedCourseId === "all"
      ? null
      : courses.find(
          (course) => course.id === selectedCourseId,
        ) ?? null;

  const filteredCourses = selectedCourse
    ? [selectedCourse]
    : courses;

  const stats = [
    {
      label: "Available Exams",
      value: coursesLoading
        ? "..."
        : String(courses.length).padStart(2, "0"),
      meta: coursesLoading
        ? "Loading courses"
        : `${courses.length} active tracks`,
      icon: BookOpen,
      iconStyle:
        "bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20",
    },
    {
      label: "Completed Exams",
      value: attemptsLoading
        ? "..."
        : String(attempts.length).padStart(2, "0"),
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
      meta: attempts.length
        ? "Across all attempts"
        : "No attempts yet",
      icon: Target,
      iconStyle:
        "bg-violet-500/10 text-violet-500 ring-1 ring-violet-500/20",
    },
    {
      label: "Passed Exams",
      value: attemptsLoading
        ? "..."
        : String(passedExams).padStart(2, "0"),
      meta: "Successful attempts",
      icon: Trophy,
      iconStyle:
        "bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20",
    },
  ];

  // Loading screen.
  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
        <div className="text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10">
            <GraduationCap className="text-primary" size={28} />
          </div>

          <div className="mx-auto mb-3 size-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />

          <p className="text-sm font-semibold">
            Preparing your dashboard
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            SecStackHQ Academy
          </p>
        </div>
      </main>
    );
  }

  if (!student) return null;

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground transition-colors duration-300">

      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[min(42rem,100vw)] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-[120px]" />
        <div className="absolute right-0 top-[45%] size-72 rounded-full bg-violet-500/[0.035] blur-[120px]" />
        <div className="absolute bottom-0 left-0 size-72 rounded-full bg-blue-500/[0.035] blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-10">

          {/* Logo */}
          <Link
            to="/academy"
            className="flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-80"
          >
            <Logo />
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/academy/dashboard"
              className="rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary"
            >
              Dashboard
            </Link>

            <Link
              to="/academy/exams"
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              Assessments
            </Link>

            <Link
              to="/academy/results"
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              Results
            </Link>
          </nav>

          {/* Account controls */}
          <div className="flex shrink-0 items-center gap-2">

            {/* Mobile navigation toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
              className="grid size-10 place-items-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted md:hidden"
            >
              {mobileMenuOpen ? (
                <X size={18} />
              ) : (
                <Menu size={18} />
              )}
            </button>

            {/* Account dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open student account menu"
                className="group flex max-w-[calc(100vw-7rem)] items-center gap-2 rounded-2xl border border-transparent p-1.5 transition hover:border-border hover:bg-card sm:gap-3"
              >
                <div className="hidden text-right sm:block">
                  <p className="max-w-40 truncate text-xs font-bold">
                    {student.full_name}
                  </p>

                  <p className="mt-1 max-w-40 truncate text-[10px] text-muted-foreground">
                    {student.email}
                  </p>
                </div>

                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-blue-600 text-xs font-bold uppercase text-white shadow-md ring-2 ring-primary/20 transition group-hover:ring-primary/40">
                  {studentInitials || "S"}
                </div>

                <ChevronDown
                  size={14}
                  className={`hidden text-muted-foreground transition-transform sm:block ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute right-0 z-50 mt-2 w-[min(17rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card p-1.5 text-foreground shadow-2xl"
                  role="menu"
                >
                  <div className="border-b border-border px-3 py-3">
                    <p className="truncate text-sm font-bold">
                      {student.full_name}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {student.email}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Student account
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void navigate({ to: "/academy/exams" });
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition hover:bg-muted"
                    >
                      <BookOpen size={15} className="text-primary" />
                      My Assessments
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void navigate({ to: "/academy/results" });
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition hover:bg-muted"
                    >
                      <Award size={15} className="text-primary" />
                      Results & Certificates
                    </button>
                  </div>

                  <div className="border-t border-border pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={loggingOut}
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <LogOut size={15} />
                      {loggingOut ? "Signing out..." : "Log out"}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile navigation dropdown */}
        {mobileMenuOpen && (
          <div className="border-t border-border bg-background/95 p-3 backdrop-blur-xl md:hidden">
            <nav className="mx-auto flex max-w-7xl flex-col gap-1">
              {[
                {
                  label: "Dashboard",
                  to: "/academy/dashboard" as const,
                  icon: Activity,
                },
                {
                  label: "Assessments",
                  to: "/academy/exams" as const,
                  icon: BookOpen,
                },
                {
                  label: "Results",
                  to: "/academy/results" as const,
                  icon: Target,
                },
                {
                  label: "Certificates",
                  to: "/academy/certificates" as const,
                  icon: Award,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    <Icon size={17} />
                    {item.label}
                    <ChevronRight size={15} className="ml-auto" />
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-10 lg:py-10">

        {/* Welcome section */}
        <motion.section
          {...animation}
          transition={{ duration: 0.35 }}
          className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
        >
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-primary sm:text-[11px]">
              <Sparkles size={12} />
              Student Portal
              <span className="size-1 rounded-full bg-primary" />
              Active
            </div>

            <h1 className="mt-4 break-words text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl xl:text-5xl">
              Welcome back,{" "}
              <span className="bg-gradient-to-r from-primary via-blue-500 to-violet-500 bg-clip-text text-transparent">
                {firstName}
              </span>
              <span className="inline-block"> 👋</span>
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Track your readiness, complete technical assessments,
              and build verified credentials with SecStackHQ Academy.
            </p>
          </div>

          <Link
            to="/academy/exams"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 hover:shadow-xl sm:w-fit"
          >
            Explore assessments
            <ArrowRight size={16} />
          </Link>
        </motion.section>

        {/* Statistics */}
        <section
          aria-label="Student performance overview"
          className="mt-7 grid grid-cols-2 gap-3 sm:mt-9 sm:gap-4 xl:grid-cols-4"
        >
          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.article
                key={stat.label}
                {...animation}
                transition={{
                  duration: 0.35,
                  delay: shouldReduceMotion ? 0 : index * 0.06,
                }}
                className="group min-w-0 rounded-2xl border border-border/80 bg-card/80 p-3.5 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold leading-tight text-muted-foreground sm:text-xs">
                    {stat.label}
                  </span>

                  <div
                    className={`grid size-8 shrink-0 place-items-center rounded-xl sm:size-10 ${stat.iconStyle}`}
                  >
                    <Icon size={17} />
                  </div>
                </div>

                <p className="mt-4 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                  {stat.value}
                </p>

                <p className="mt-1 flex items-center gap-1 text-[9px] leading-relaxed text-muted-foreground sm:text-[11px]">
                  <TrendingUp
                    size={11}
                    className="shrink-0 text-primary/70"
                  />
                  <span className="truncate">{stat.meta}</span>
                </p>
              </motion.article>
            );
          })}
        </section>

        {/* Recent results */}
        <section className="mt-10 sm:mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary sm:text-xs">
                Performance
              </p>

              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Recent exam results
              </h2>

              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Review your submitted assessments and scores.
              </p>
            </div>

            <Link
              to="/academy/results"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary transition hover:gap-2 sm:text-sm"
            >
              View all
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            {attemptsLoading ? (
              <div className="space-y-4 p-5 sm:p-8">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="flex animate-pulse items-center gap-4"
                  >
                    <div className="size-11 rounded-xl bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded bg-muted" />
                      <div className="h-2 w-1/2 rounded bg-muted" />
                    </div>
                    <div className="h-6 w-16 rounded-lg bg-muted" />
                  </div>
                ))}
              </div>
            ) : attemptsError ? (
              <div className="p-8 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-500/10 text-red-500">
                  <Activity size={22} />
                </div>

                <p className="mt-3 text-sm font-bold">
                  Unable to load exam results
                </p>

                <p className="mt-1 break-words text-xs text-muted-foreground">
                  {attemptsError}
                </p>
              </div>
            ) : attempts.length === 0 ? (
              <div className="px-5 py-10 text-center sm:py-12">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <BookOpen size={25} />
                </div>

                <h3 className="mt-4 text-base font-bold">
                  Your journey starts here
                </h3>

                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  You haven't completed any assessments yet.
                  Take your first exam to start tracking your performance.
                </p>

                <Link
                  to="/academy/exams"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground transition hover:opacity-90 sm:text-sm"
                >
                  Take your first exam
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {attempts.slice(0, 5).map((attempt, index) => (
                  <motion.div
                    key={attempt.id}
                    {...animation}
                    transition={{ duration: 0.3, delay: index * 0.04 }}
                    className="flex min-w-0 flex-col gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:size-11">
                        <GraduationCap size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-bold">
                          {attempt.exam_title}
                        </h3>

                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground sm:text-xs">
                          <CalendarDays size={12} />
                          {new Date(
                            attempt.submitted_at,
                          ).toLocaleDateString(undefined, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}

                          <span>·</span>

                          {attempt.correct_answers}/
                          {attempt.total_questions} correct
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-between gap-3 border-t border-border/60 pt-3 sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xl font-extrabold tabular-nums">
                          {Number(attempt.score_percentage)}%
                        </p>

                        <p className="text-[10px] text-muted-foreground">
                          Assessment score
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold sm:text-xs ${
                          attempt.passed
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
                        }`}
                      >
                        {attempt.passed ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <X size={12} />
                        )}

                        {attempt.passed ? "Passed" : "Not passed"}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Promotional hero */}
        <motion.section
          {...animation}
          transition={{ duration: 0.4 }}
          className="relative mt-8 overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-950 via-[#10254c] to-indigo-950 p-5 text-white shadow-xl sm:mt-10 sm:p-8 lg:p-10"
        >
          {/* Decorative elements */}
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="pointer-events-none absolute right-5 top-5 opacity-[0.08] sm:right-10 sm:top-8">
            <BrainCircuit size={140} strokeWidth={0.7} />
          </div>

          <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-blue-100 backdrop-blur-sm sm:text-xs">
                <GraduationCap size={14} className="text-blue-300" />
                Skill Verification & Practice
              </span>

              <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
                Turn your knowledge into{" "}
                <span className="bg-gradient-to-r from-blue-300 to-violet-300 bg-clip-text text-transparent">
                  verified skills.
                </span>
              </h2>

              <p className="mt-3 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm sm:leading-7">
                Take structured, time-boxed assessments across
                technology domains. Identify your strengths,
                improve your knowledge, and earn certificates
                that demonstrate your skills.
              </p>

              <div className="mt-5 flex flex-wrap gap-3 text-[10px] font-medium text-slate-300 sm:text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400" />
                  Free assessments
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400" />
                  Instant results
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400" />
                  Certificates
                </span>
              </div>
            </div>

            <div className="relative flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                to="/academy/exams"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-xs font-bold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50 sm:w-fit sm:text-sm"
              >
                Explore available exams
                <ArrowRight size={16} />
              </Link>

              <Link
                to="/academy/results"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:w-fit sm:text-sm"
              >
                <Award size={15} />
                View my achievements
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Available assessments */}
        <section className="mt-10 sm:mt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary sm:text-xs">
                Learning tracks
              </p>

              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                Available assessments
              </h2>

              <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Explore technical courses and test your knowledge
                through structured assessments.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">

              {/* Course dropdown */}
              <div
                ref={courseDropdownRef}
                className="relative w-full sm:w-auto"
              >
                <button
                  type="button"
                  disabled={
                    coursesLoading || courses.length === 0
                  }
                  onClick={() =>
                    setCourseDropdownOpen((prev) => !prev)
                  }
                  aria-expanded={courseDropdownOpen}
                  aria-haspopup="listbox"
                  aria-label="Select a course"
                  className="inline-flex w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-semibold text-foreground shadow-sm transition hover:border-primary/40 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 sm:w-64 sm:py-2.5"
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <Filter
                      size={14}
                      className="shrink-0 text-primary"
                    />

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
                      courseDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {courseDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute left-0 right-0 z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-background p-1.5 text-foreground shadow-2xl sm:left-auto sm:right-0 sm:w-72"
                    role="listbox"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedCourseId === "all"}
                      onClick={() => {
                        setSelectedCourseId("all");
                        setCourseDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-xs transition ${
                        selectedCourseId === "all"
                          ? "bg-primary/10 font-bold text-primary"
                          : "text-foreground/90 hover:bg-muted"
                      }`}
                    >
                      All Courses ({courses.length})

                      {selectedCourseId === "all" && (
                        <Check size={14} />
                      )}
                    </button>

                    <div className="my-1 border-t border-border" />

                    <div className="max-h-64 space-y-0.5 overflow-y-auto">
                      {courses.map((course) => {
                        const CourseIcon = course.icon;
                        const isSelected =
                          selectedCourseId === course.id;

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
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-3 text-left text-xs transition ${
                              isSelected
                                ? "bg-primary/10 font-bold text-primary"
                                : "text-foreground/90 hover:bg-muted"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <CourseIcon
                                size={15}
                                className={`shrink-0 ${course.accent}`}
                              />

                              <span className="truncate">
                                {course.title}
                              </span>
                            </span>

                            {isSelected && (
                              <Check
                                size={14}
                                className="shrink-0"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </div>

              <Link
                to="/academy/exams"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs font-semibold transition hover:border-primary/40 hover:bg-accent sm:w-auto sm:py-2.5"
              >
                Full catalog
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Courses loading */}
          {coursesLoading ? (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-2xl border border-border/80 bg-card/70 p-6"
                >
                  <div className="size-11 rounded-xl bg-muted" />
                  <div className="mt-5 h-3 w-1/3 rounded bg-muted" />
                  <div className="mt-3 h-5 w-2/3 rounded bg-muted" />
                  <div className="mt-3 h-3 w-full rounded bg-muted" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : coursesError ? (
            <div className="mt-5 rounded-2xl border border-red-500/20 bg-card p-8 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-red-500/10 text-red-500">
                <Activity size={22} />
              </div>

              <p className="mt-3 text-sm font-bold text-red-500">
                Unable to load courses
              </p>

              <p className="mt-2 break-words text-xs text-muted-foreground">
                {coursesError}
              </p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-border/80 bg-card px-5 py-10 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <BookOpen size={22} />
              </div>

              <h3 className="mt-4 font-bold">
                No active courses available
              </h3>

              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Check back soon for newly published assessments.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              {filteredCourses.map((exam, index) => {
                const Icon = exam.icon;

                return (
                  <motion.article
                    key={exam.id}
                    {...animation}
                    transition={{
                      duration: 0.35,
                      delay: shouldReduceMotion ? 0 : index * 0.06,
                    }}
                    className={`group flex min-w-0 flex-col justify-between rounded-2xl border border-border/80 bg-card/90 p-4 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-6 ${exam.glow}`}
                  >
                    <div>
                      {/* Card top */}
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`grid size-11 shrink-0 place-items-center rounded-xl bg-muted/70 ring-1 ring-border sm:size-12 ${exam.accent}`}
                        >
                          <Icon size={22} />
                        </div>

                        <div className="flex flex-wrap justify-end gap-1.5">
                          <span className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[9px] font-semibold text-muted-foreground sm:text-[10px]">
                            Pass {exam.passingPercentage}%
                          </span>

                          <span
                            className={`rounded-full border px-2.5 py-1 text-[9px] font-bold sm:text-[10px] ${exam.badgeBg}`}
                          >
                            FREE
                          </span>
                        </div>
                      </div>

                      {/* Card content */}
                      <div className="mt-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-primary">
                          {exam.category}
                        </p>

                        <h3 className="mt-1.5 break-words text-lg font-extrabold tracking-tight sm:text-xl">
                          {exam.title}
                        </h3>

                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {exam.description}
                        </p>
                      </div>
                    </div>

                    {/* Card bottom */}
                    <div className="mt-6">
                      <div className="grid grid-cols-2 gap-2 border-t border-border/80 pt-4">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                            <BookOpen size={14} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-bold tabular-nums">
                              {exam.questions}
                            </p>
                            <p className="text-[9px] text-muted-foreground sm:text-[10px]">
                              Questions
                            </p>
                          </div>
                        </div>

                        <div className="flex min-w-0 items-center gap-2">
                          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-500/10 text-violet-500">
                            <Clock3 size={14} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-bold tabular-nums">
                              {exam.duration} min
                            </p>
                            <p className="text-[9px] text-muted-foreground sm:text-[10px]">
                              Duration
                            </p>
                          </div>
                        </div>
                      </div>

                      <Link
                        to="/academy/exams/$examId"
                        params={{ examId: exam.id }}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-xs font-bold transition-all duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground group-hover:border-primary/50 sm:text-sm"
                      >
                        View exam details

                        <ArrowRight
                          size={15}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick navigation */}
        <section
          aria-label="Quick navigation"
          className="mt-10 sm:mt-12"
        >
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary sm:text-xs">
              Your workspace
            </p>

            <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
              Quick access
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {quickLinks.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.to}
                  {...animation}
                  transition={{
                    duration: 0.3,
                    delay: shouldReduceMotion ? 0 : index * 0.05,
                  }}
                >
                  <Link
                    to={item.to}
                    className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/80 bg-card/80 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-card hover:shadow-lg sm:gap-4 sm:p-5"
                  >
                    <div
                      className={`grid size-11 shrink-0 place-items-center rounded-xl transition group-hover:scale-105 ${item.bg} ${item.color}`}
                    >
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {item.title}
                      </p>

                      <p className="mt-1 truncate text-[10px] text-muted-foreground sm:text-xs">
                        {item.description}
                      </p>
                    </div>

                    <ChevronRight
                      size={17}
                      className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
                    />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Motivational bottom banner */}
        <section className="mt-8 rounded-2xl border border-border/80 bg-card/60 p-4 sm:mt-10 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Zap size={19} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold sm:text-sm">
                  Keep learning. Keep growing.
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground sm:text-xs">
                  Every assessment is another step toward mastering your skills.
                </p>
              </div>
            </div>

            <Link
              to="/academy/exams"
              className="inline-flex shrink-0 items-center justify-center gap-2 text-xs font-bold text-primary transition hover:gap-3"
            >
              Continue learning
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 pb-4 text-center text-[10px] text-muted-foreground sm:mt-12 sm:flex-row sm:text-left sm:text-xs">
          <Link
            to="/academy"
            className="flex items-center gap-2 transition hover:text-primary"
          >
            <GraduationCap size={16} className="text-primary" />
            <span className="font-semibold">
              SecStackHQ Academy
            </span>
          </Link>

          <span>
            Learn. Test. Prove Your Skills.
          </span>

          <span>
            Develop · Secure · Grow
          </span>
        </footer>
      </div>
    </main>
  );
}
