
import {
  createFileRoute,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Clock3,
  Code2,
  Database,
  GraduationCap,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Loader2,
  Layers,
  Palette,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/common/Logo";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_public/academy/exams")({
  component: AvailableExamsPage,
});

type Course = {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  category: string | null;
  icon: string | null;
  duration_minutes: number;
  total_questions: number;
  passing_percentage: number;
  is_active: boolean;
};

const iconMap: Record<string, LucideIcon> = {
  Code: Code2,
  Code2,
  Database,
  Shield: ShieldCheck,
  ShieldCheck,
  Brain: BrainCircuit,
  BrainCircuit,
  Terminal,
  Layers,
  Palette,
  BookOpen,
};

function getCourseIcon(icon: string | null): LucideIcon {
  return iconMap[icon ?? ""] ?? BookOpen;
}

function getCourseStyle(courseId: string) {
  const styles: Record<string, string> = {
    "web-development": "text-blue-500",
    "database-management": "text-cyan-500",
    cybersecurity: "text-emerald-500",
    python: "text-amber-500",
    "software-engineering": "text-violet-500",
    "artificial-intelligence": "text-pink-500",
  };

  return styles[courseId] ?? "text-primary";
}

function AvailableExamsPage() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");

  // Load active courses from Supabase.
  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      setLoading(true);
      setLoadError("");

      const { data, error } = await supabase
        .from("academy_courses")
        .select(
          "id, course_id, title, description, category, icon, duration_minutes, total_questions, passing_percentage, is_active"
        )
        .eq("is_active", true)
        .order("title", { ascending: true });

      if (!mounted) return;

      if (error) {
        console.error("Academy courses error:", error);
        setLoadError(error.message);
        setCourses([]);
      } else {
        setCourses((data ?? []) as Course[]);
      }

      setLoading(false);
    }

    // Only fetch on the exam listing page.
    if (
      pathname === "/academy/exams" ||
      pathname === "/academy/exams/"
    ) {
      void loadCourses();
    }

    return () => {
      mounted = false;
    };
  }, [pathname]);

  // Categories are generated from active database courses.
  const categories = useMemo(() => {
    const values = Array.from(
      new Set(
        courses
          .map((course) => course.category?.trim())
          .filter((value): value is string => Boolean(value))
      )
    );

    return ["All Categories", ...values];
  }, [courses]);

  const hasActiveFilters =
    search.trim() !== "" || category !== "All Categories";

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesSearch =
        !query ||
        course.title.toLowerCase().includes(query) ||
        (course.description ?? "").toLowerCase().includes(query) ||
        (course.category ?? "").toLowerCase().includes(query) ||
        course.course_id.toLowerCase().includes(query);

      const matchesCategory =
        category === "All Categories" ||
        course.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [courses, search, category]);

  function resetFilters() {
    setSearch("");
    setCategory("All Categories");
  }

  // Keep hooks above this conditional to follow React's Rules of Hooks.
  if (
    pathname !== "/academy/exams" &&
    pathname !== "/academy/exams/"
  ) {
    return <Outlet />;
  }

  return (
    <main className="relative min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[130px]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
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
            <Logo />
            <span className="hidden truncate font-display text-sm font-bold sm:inline sm:text-xl">
              Academy
            </span>
          </Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col justify-between gap-6 border-b border-border/80 pb-8 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles size={12} />
              Assessment Center
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Available Exams
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Choose an assessment to test your skills, measure your
              readiness, and earn achievement credentials.
            </p>
          </div>

          {/* Dynamic Course Count */}
          <div className="flex w-fit items-center gap-3.5 rounded-2xl border border-border/80 bg-card/90 px-4 py-3 shadow-2xs">
            <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <BookOpen size={18} />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none">
                {courses.length} Tracks
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                MCQ assessments available
              </p>
            </div>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.35 }}
          aria-label="Filter assessments"
          className="mt-7 rounded-2xl border border-border/80 bg-card/90 p-4 shadow-2xs sm:p-5"
        >
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <SlidersHorizontal size={14} className="text-primary" />
              <span>Filter &amp; Search</span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
              >
                <RotateCcw size={12} />
                Reset filters
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            {/* Search */}
            <div className="relative sm:col-span-2 lg:col-span-8">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by course, skill, or keyword..."
                aria-label="Search courses"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            {/* Dynamic Category */}
            <div className="lg:col-span-4">
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter by category"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                {categories.map((item) => (
                  <option
                  key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </motion.section>

        {/* Course Results */}
        <section className="mt-8" aria-label="Available assessments">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
              Explore assessments
            </h2>

            <span className="rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              {filteredCourses.length}{" "}
              {filteredCourses.length === 1 ? "exam" : "exams"} shown
            </span>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                Loading available assessments...
              </p>
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-destructive/30 bg-card px-6 py-14 text-center">
              <h3 className="font-bold">Unable to load assessments</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Try again
              </button>
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course, index) => {
                const Icon = getCourseIcon(course.icon);

                return (
                  <motion.article
                    key={course.course_id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: index * 0.05,
                    }}
                    className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                  >
                    <div>
                      {/* Card Top */}
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`grid size-11 shrink-0 place-items-center rounded-xl bg-muted/70 ring-1 ring-border ${getCourseStyle(course.course_id)}`}
                        >
                          <Icon size={21} />
                        </div>

                        <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                          Free
                        </span>
                      </div>

                      {/* Category */}
                      <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-primary">
                        {course.category || "General"}
                      </p>

                      <h3 className="mt-1 text-lg font-bold leading-snug tracking-tight">
                        {course.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {course.description ||
                          "Explore this assessment and evaluate your skills."}
                      </p>
                    </div>

                    {/* Metadata */}
                    <div className="mt-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4 text-xs font-medium text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen size={14} className="text-foreground/60" />
                          {course.total_questions} Questions
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-foreground/60" />
                          {course.duration_minutes} Minutes
                        </span>
                      </div>

                      <div className="mt-2 text-xs text-muted-foreground">
                        Passing score: {course.passing_percentage}%
                      </div>

                      {/* Exam Link */}
                      <Link
                        to="/academy/exams/$examId"
                        params={{ examId: course.course_id }}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm font-semibold transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                      >
                        View assessment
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
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
                <Search size={22} />
              </div>

              <h3 className="mt-4 text-base font-bold sm:text-lg">
                {courses.length === 0
                  ? "No assessments available"
                  : "No matching exams"}
              </h3>

              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {courses.length === 0
                  ? "New assessments will appear here when they are published."
                  : "No assessments match your current search or category."}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
                >
                  <RotateCcw size={14} />
                  Reset filters
                </button>
              )}
            </div>
          )}
        </section>

        {/* Guidelines */}
        <aside
          aria-label="Assessment guidelines"
          className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Clock3 size={18} />
            </div>

            <div>
              <h3 className="text-sm font-bold sm:text-base">
                Before starting an assessment
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Each assessment runs on a strict timer once started.
                Make sure you have a stable connection and uninterrupted
                time before launching a test.
              </p>
            </div>
          </div>
        </aside>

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
