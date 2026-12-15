
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  ClipboardList,
  Users,
  Award,
  CheckCircle2,
  XCircle,
  Clock3,
  RotateCcw,
  Eye,
  Loader2,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute(
  "/admin/_protected/academy-attempts"
)({
  head: () => ({
    meta: [{ title: "Academy Attempts — SecStackHQ Admin" }],
  }),
  component: AcademyAttemptsPage,
});

type Attempt = {
  id: string;
  student_id: string;
  exam_id: string;
  exam_title: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  time_taken_seconds: number;
  passed: boolean;
  submitted_at: string;
  screen_leave_count: number;
};

type Student = {
  id: string;
  full_name: string;
  email: string;
};

type AttemptWithStudent = Attempt & {
  student: Student | null;
};

type Course = {
  course_id: string;
  title: string;
};

function AcademyAttemptsPage() {
  const [attempts, setAttempts] = useState<AttemptWithStudent[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedAttempt, setSelectedAttempt] =
    useState<AttemptWithStudent | null>(null);

  const loadAttempts = useCallback(async () => {
    setLoading(true);

    const [
      { data: attemptData, error: attemptError },
      { data: courseData, error: courseError },
    ] = await Promise.all([
      supabase
        .from("academy_attempts")
        .select("*")
        .order("submitted_at", { ascending: false }),

      supabase
        .from("academy_courses")
        .select("course_id, title")
        .order("title", { ascending: true }),
    ]);

    if (attemptError) {
      toast.error("Could not load exam attempts: " + attemptError.message);
      setAttempts([]);
      setLoading(false);
      return;
    }

    if (courseError) {
      toast.error("Could not load courses: " + courseError.message);
    }

    const rows = (attemptData ?? []) as Attempt[];
    setCourses((courseData ?? []) as Course[]);

    const studentIds = [
      ...new Set(rows.map((attempt) => attempt.student_id)),
    ];

    let studentMap = new Map<string, Student>();

    if (studentIds.length > 0) {
      const { data: studentData, error: studentError } = await supabase
        .from("students")
        .select("id, full_name, email")
        .in("id", studentIds);

      if (studentError) {
        toast.error("Could not load student profiles: " + studentError.message);
      } else {
        studentMap = new Map(
          ((studentData ?? []) as Student[]).map((student) => [
            student.id,
            student,
          ])
        );
      }
    }

    setAttempts(
      rows.map((attempt) => ({
        ...attempt,
        student: studentMap.get(attempt.student_id) ?? null,
      }))
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        if (mounted) {
          toast.error("Please sign in again.");
          setLoading(false);
        }
        return;
      }

      const { data: isAdmin, error } = await supabase.rpc(
        "is_academy_admin"
      );

      if (error || isAdmin !== true) {
        if (mounted) {
          toast.error("Your account does not have Academy admin access.");
          setLoading(false);
        }
        return;
      }

      if (mounted) {
        setAuthorized(true);
        await loadAttempts();
      }
    }

    void initialize();

    return () => {
      mounted = false;
    };
  }, [loadAttempts]);

  const getCourseTitle = (examId: string) =>
    courses.find((course) => course.course_id === examId)?.title ?? examId;

  const filteredAttempts = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return attempts.filter((attempt) => {
      const studentName = attempt.student?.full_name ?? "";
      const studentEmail = attempt.student?.email ?? "";

      const matchesSearch =
        !searchText ||
        studentName.toLowerCase().includes(searchText) ||
        studentEmail.toLowerCase().includes(searchText) ||
        attempt.exam_title.toLowerCase().includes(searchText) ||
        attempt.exam_id.toLowerCase().includes(searchText);

      const matchesCourse =
        selectedCourse === "all" ||
        attempt.exam_id === selectedCourse;

      const matchesStatus =
        selectedStatus === "all" ||
        (selectedStatus === "passed" && attempt.passed) ||
        (selectedStatus === "failed" && !attempt.passed);

      return matchesSearch && matchesCourse && matchesStatus;
    });
  }, [attempts, search, selectedCourse, selectedStatus]);

  const passedCount = attempts.filter((attempt) => attempt.passed).length;
  const failedCount = attempts.length - passedCount;

  const averageScore = attempts.length
    ? Math.round(
      attempts.reduce(
        (total, attempt) => total + Number(attempt.score_percentage || 0),
        0
      ) / attempts.length
    )
    : 0;

  const formatDate = (date: string) =>
    new Date(date).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const formatDuration = (seconds: number) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading Academy attempts...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-border bg-card p-8 text-center">
        <XCircle className="mx-auto mb-3 h-10 w-10 text-destructive" />
        <h1 className="text-xl font-bold">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is not authorized to view Academy exam attempts.
          Ask an existing administrator to grant Academy admin access.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#2f6bff]">
            <ClipboardList className="h-4 w-4" />
            Academy Management
          </div>

          <h1 className="font-['Sora'] text-2xl font-bold tracking-tight">
            Exam Attempts & Results
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Monitor student assessments, scores, and pass/fail results.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAttempts()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-accent"
        >
          <RotateCcw className="h-4 w-4" />
          Refresh Results
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Attempts",
            value: attempts.length,
            icon: ClipboardList,
            color: "text-[#2f6bff]",
            bg: "bg-[#2f6bff]/10",
          },
          {
            label: "Passed",
            value: passedCount,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-500/10",
          },
          {
            label: "Failed",
            value: failedCount,
            icon: XCircle,
            color: "text-red-500",
            bg: "bg-red-500/10",
          },
          {
            label: "Average Score",
            value: `${averageScore}%`,
            icon: TrendingUp,
            color: "text-violet-500",
            bg: "bg-violet-500/10",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {stat.label}
                </p>
                <div className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <p className="mt-2 text-3xl font-bold">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search student name, email, or course..."
              className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#2f6bff]"
            />
          </div>

          <select
            value={selectedCourse}
            onChange={(event) => setSelectedCourse(event.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm lg:w-60"
          >
            <option value="all">All Courses</option>
            {courses.map((course) => (
              <option key={course.course_id} value={course.course_id}>
                {course.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm lg:w-44"
          >
            <option value="all">All Results</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </section>

      {/* Attempts table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-['Sora'] text-base font-semibold">
            Student Assessment Records
          </h2>
          <span className="text-xs text-muted-foreground">
            {filteredAttempts.length} attempt(s)
          </span>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <h3 className="font-semibold">No attempts found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Student exam submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40">
                  <tr className="text-xs text-muted-foreground">
                    <th className="px-5 py-4 font-semibold">Student</th>
                    <th className="px-5 py-4 font-semibold">Course</th>
                    <th className="px-5 py-4 font-semibold">Score</th>
                    <th className="px-5 py-4 font-semibold">Correct</th>
                    <th className="px-5 py-4 font-semibold">Duration</th>
                    <th className="px-5 py-4 font-semibold">Screen Leaves</th>
                    <th className="px-5 py-4 font-semibold">Result</th>
                    <th className="px-5 py-4 font-semibold">Submitted</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {filteredAttempts.map((attempt) => (
                    <tr
                      key={attempt.id}
                      className="transition hover:bg-accent/30"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {attempt.student?.full_name || "Unknown Student"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {attempt.student?.email || "Email unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {getCourseTitle(attempt.exam_id)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-bold tabular-nums">
                          {Number(attempt.score_percentage).toFixed(1)}%
                        </span>
                      </td>

                      <td className="px-5 py-4 text-muted-foreground">
                        {attempt.correct_answers}/{attempt.total_questions}
                      </td>

                      <td className="px-5 py-4 text-muted-foreground">
                        {formatDuration(attempt.time_taken_seconds)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${Number(attempt.screen_leave_count || 0) > 0
                              ? "bg-amber-500/10 text-amber-600"
                              : "bg-emerald-500/10 text-emerald-600"
                            }`}
                        >
                          {Number(attempt.screen_leave_count || 0)} times
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${attempt.passed
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-red-500/10 text-red-500"
                            }`}
                        >
                          {attempt.passed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          {attempt.passed ? "Passed" : "Failed"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs text-muted-foreground">
                        {formatDate(attempt.submitted_at)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAttempt(attempt)}
                          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:border-[#2f6bff]/40 hover:bg-[#2f6bff]/10 hover:text-[#2f6bff]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Attempt details modal */}
      {selectedAttempt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="font-['Sora'] text-xl font-bold">
                  Attempt Details
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Student assessment result
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p className="text-xs text-muted-foreground">Student</p>
                <h3 className="mt-1 font-semibold">
                  {selectedAttempt.student?.full_name || "Unknown Student"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {selectedAttempt.student?.email || "Email unavailable"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-xs text-muted-foreground">Assessment</p>
                <h3 className="mt-1 font-semibold">
                  {getCourseTitle(selectedAttempt.exam_id)}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {selectedAttempt.exam_id}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Final Score</p>
                  <p className="mt-1 text-2xl font-bold">
                    {Number(selectedAttempt.score_percentage).toFixed(1)}%
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Result</p>
                  <p
                    className={`mt-2 font-bold ${selectedAttempt.passed
                        ? "text-emerald-600"
                        : "text-red-500"
                      }`}
                  >
                    {selectedAttempt.passed ? "Passed" : "Failed"}
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">
                    Correct Answers
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {selectedAttempt.correct_answers}/
                    {selectedAttempt.total_questions}
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">
                    Time Taken
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xl font-bold">
                    <Clock3 className="h-4 w-4 text-muted-foreground" />
                    {formatDuration(selectedAttempt.time_taken_seconds)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Submitted</span>
                  <span className="text-right font-medium">
                    {formatDate(selectedAttempt.submitted_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Attempt ID</span>
                  <span className="max-w-[65%] break-all text-right text-xs text-muted-foreground">
                    {selectedAttempt.id}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="w-full rounded-lg bg-[#2f6bff] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2f6bff]/90"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
