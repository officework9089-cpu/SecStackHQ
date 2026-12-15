import {
  createFileRoute,
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Code2,
  Database,
  GraduationCap,
  Palette,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
  Loader2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

import { GradientText } from "@/components/motion";
import academy from "@/assets/Futuristic Blue Cybersecurity Abstract Background.png";

export const Route = createFileRoute("/_public/academy")({
  head: () => ({
    meta: [
      { title: "SecStackHQ Academy — Learn. Test. Prove Your Skills." },
      {
        name: "description",
        content:
          "Build your technical knowledge, take free skills assessments, and earn achievement certificates with SecStackHQ Academy.",
      },
    ],
  }),
  component: AcademyPage,
});

type AcademyCourse = {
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

const courseIcons: Record<string, typeof Code2> = {
  code: Code2,
  code2: Code2,
  web: Code2,
  database: Database,
  terminal: Terminal,
  cybersecurity: ShieldCheck,
  shield: ShieldCheck,
  python: BrainCircuit,
  brain: BrainCircuit,
  ai: BrainCircuit,
  design: Palette,
  palette: Palette,
  book: BookOpen,
};
const benefits = [
  {
    title: "Free skills assessments",
    description: "Zero paywalls across all core engineering tracks.",
    icon: BookOpen,
  },
  {
    title: "Instant assessment results",
    description: "Immediate scoring and accuracy breakdown on submit.",
    icon: TrendingUp,
  },
  {
    title: "Verified certificates",
    description: "Printable PDF credentials with unique reference IDs.",
    icon: Award,
  },
  {
    title: "Progress tracking",
    description: "Centralized student dashboard for every attempt.",
    icon: CheckCircle2,
  },
] as const;

function AcademyPage() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const navigate = useNavigate();
  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      setCoursesLoading(true);

      const { data, error } = await supabase
        .from("academy_courses")
        .select(
          "id, course_id, title, description, category, icon, duration_minutes, total_questions, passing_percentage, is_active"
        )
        .eq("is_active", true)
        .order("title", { ascending: true });

      if (error) {
        console.error("Academy courses loading error:", error.message);

        if (mounted) {
          setCourses([]);
          setCoursesLoading(false);
        }

        return;
      }

      if (mounted) {
        setCourses((data ?? []) as AcademyCourse[]);
        setCoursesLoading(false);
      }
    }

    void loadCourses();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleAssessmentAccess(
    target:
      | { to: "/academy/exams" }
      | { to: "/academy/exams/$examId"; params: { examId: string } },
    authRedirectTo: "/academy/login" | "/academy/register" = "/academy/login",
  ) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      await navigate({
        to: authRedirectTo,
        search: { redirectTo: target.to },
      });
      return;
    }

    if ("params" in target) {
      await navigate({ to: target.to, params: target.params });
    } else {
      await navigate({ to: target.to });
    }
  }

  if (pathname !== "/academy" && pathname !== "/academy/") {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden  text-foreground">
      {/* Hero Section */}
      <section className="relative border-b border-border/70 pt-24 pb-16 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28">
        {/* <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_60%,transparent_100%)]"
        />

        <div className="pointer-events-none absolute -top-32 left-1/2 size-[480px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" /> */}

        <div className="absolute inset-0 -z-30">
          <img
            src={academy}
            alt="SecStackHQ Infrastructure"
            className="size-full object-cover object-center  dark:opacity-20"
          />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <GraduationCap className="size-4" />
              SecStackHQ Academy
            </div>

            <h1 className="max-w-2xl font-['Sora'] text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              Learn. Test.
              <br />
              <GradientText>Prove Your Skills.</GradientText>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Turn your technical knowledge into measurable progress. Explore
              structured assessments, test your mastery, and earn achievement
              certificates with SecStackHQ Academy.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/academy/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 sm:text-base"
              >
                Create Student Account
                <ArrowRight className="size-4" />
              </Link>

              <Link
                to="/academy/login"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card/80 px-6 text-sm font-semibold transition hover:border-primary/50 hover:bg-accent sm:text-base"
              >
                Student Login
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                100% Free assessments
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                Verified certificates
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                Instant scoring
              </span>
            </div>
          </motion.div>

          {/* Hero Portal Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="relative mx-auto w-full max-w-lg"
          >
            <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-primary/10 blur-3xl" />

            <div className="relative overflow-hidden rounded-3xl border border-border/80  p-5 shadow-2xl sm:p-7">
              <div className="flex items-center justify-between border-b border-border/80 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                    Academy Portal
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                    Your next milestone
                  </h2>
                </div>
                <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  <Award className="size-5" />
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="size-3.5" />
                    Skills Assessment
                  </span>
                  <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Free
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
                  Web Development
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Test your knowledge of modern web technologies and architecture.
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="size-3.5 text-foreground/60" />
                    Multiple choice
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="size-3.5 text-foreground/60" />
                    Timed exam
                  </span>
                </div>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-[72%] rounded-full bg-primary" />
                </div>
                <p className="mt-2 text-right text-[11px] font-medium text-muted-foreground">
                  Your progress starts here
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border/80 bg-background/60 p-4">
                  <div className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Users className="size-4" />
                  </div>
                  <p className="mt-3 text-base font-bold">Students</p>
                  <p className="text-xs text-muted-foreground">
                    Build your profile
                  </p>
                </div>
                <div className="rounded-2xl border border-border/80 bg-background/60 p-4">
                  <div className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Award className="size-4" />
                  </div>
                  <p className="mt-3 text-base font-bold">Certificates</p>
                  <p className="text-xs text-muted-foreground">
                    Verify achievements
                  </p>
                </div>
              </div>
            </div>

            {/* Floating Pill */}
            <div className="absolute -right-2 -top-3.5 hidden rounded-xl border border-border/80 bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs sm:block lg:-right-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-500" />
                <span className="text-xs font-bold">Verified credentials</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Learning Tracks / Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Explore assessments
          </span>
          <h2 className="mt-3 font-['Sora'] text-3xl font-extrabold tracking-tight sm:text-4xl">
            Choose Your <GradientText>Learning Path</GradientText>
          </h2>
          <p className="mt-3.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Explore technical disciplines and evaluate your knowledge through
            structured skills assessments.
          </p>
        </div>
        <div className="mt-10">
          {coursesLoading ? (
            <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-primary" />
              Loading available assessments...
            </div>
          ) : courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <BookOpen className="mx-auto size-10 text-muted-foreground" />

              <h3 className="mt-4 font-semibold">
                No assessments available
              </h3>

              <p className="mt-2 text-sm text-muted-foreground">
                New learning paths will appear here when they become available.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, index) => {
                const Icon =
                  courseIcons[course.icon?.toLowerCase() ?? ""] ?? BookOpen;

                return (
                  <motion.article
                    key={course.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: index * 0.05 }}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="grid size-11 place-items-center rounded-xl bg-muted/70 text-primary ring-1 ring-border">
                          <Icon className="size-5" />
                        </div>

                        <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {course.category || "Skills Assessment"}
                        </span>
                      </div>

                      <h3 className="mt-5 text-lg font-bold tracking-tight">
                        {course.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {course.description || "Test your knowledge with this skills assessment."}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <BookOpen className="size-3.5" />
                          {course.total_questions} Questions
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Clock3 className="size-3.5" />
                          {course.duration_minutes} Minutes
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Award className="size-3.5" />
                          {course.passing_percentage}% Passing
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void handleAssessmentAccess({
                          to: "/academy/exams/$examId",
                          params: { examId: course.course_id },
                        })
                      }
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm font-semibold transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                    >
                      Start assessment
                      <ArrowRight className="size-4" />
                    </button>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="border-y border-border/70 bg-muted/30">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Built for learners
            </span>
            <h2 className="mt-3 font-['Sora'] text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Your knowledge.
              <br />
              <GradientText>Your achievement.</GradientText>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              A dedicated portal to assess your technical skills, understand
              your performance, and maintain a verified record of your learning
              journey.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs transition hover:border-primary/30"
                >
                  <div className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold sm:text-base">
                    {benefit.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-slate-950 via-[#0d2247] to-indigo-950 px-6 py-14 text-center text-white shadow-2xl sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-20 -top-32 size-80 rounded-full bg-blue-600/25 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-32 -right-20 size-80 rounded-full bg-cyan-500/20 blur-[100px]" />

          <div className="relative">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-cyan-300 backdrop-blur-xs">
              <GraduationCap className="size-7" />
            </div>

            <h2 className="mt-5 font-['Sora'] text-3xl font-extrabold tracking-tight sm:text-4xl">
              Ready to prove what you know?
            </h2>
            <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Create your free student account and take your first step toward
              measuring your technical skills.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/academy/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-7 text-sm font-bold text-slate-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                Join SecStackHQ Academy
                <ArrowRight className="size-4" />
              </Link>
              <button
                type="button"
                onClick={() =>
                  void handleAssessmentAccess(
                    { to: "/academy/exams" },
                    "/academy/register",
                  )
                }
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Explore assessments
                <ArrowRight className="size-4" />
              </button>
            </div>

            <p className="mt-6 text-xs text-slate-400">
              SecStackHQ Academy · Develop · Secure · Grow
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}