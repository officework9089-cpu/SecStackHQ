import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Flag,
  GraduationCap,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_public/academy/exams/$examId")({
  component: ExamAttemptPage,
});

type Question = {
  id: string;
  question: string;
  options: string[];
  topic: string | null;
  difficulty: string;
  marks: number;
  sort_order: number;
};

type Exam = {
  course_id: string;
  title: string;
  duration: number;
  passing_percentage: number;
  questions: Question[];
};

type ExamResult = {
  attempt_id: string;
  exam_title: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  passing_percentage: number;
  passed: boolean;
};

type ExistingAttempt = {
  id: string;
  exam_title: string;
  score_percentage: number;
  passed: boolean;
  submitted_at: string;
};

/** Progress saved locally so an accidental refresh/close never loses work or resets the clock. */
type SavedSession = {
  endTime: number;
  answers: Record<string, number>;
  current: number;
  violations: number;
};

const STORAGE_PREFIX = "secstack-academy-exam";

type KeyboardLockNavigator = Navigator & {
  keyboard?: { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
};

function ExamAttemptPage() {
  const { examId } = Route.useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState<Exam | null>(null);
  const [examLoading, setExamLoading] = useState(true);
  const [examError, setExamError] = useState("");
  const [result, setResult] = useState<ExamResult | null>(null);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const [violations, setViolations] = useState(0);
  const [notice, setNotice] = useState("");

  const [authLoading, setAuthLoading] = useState(true);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveError, setSaveError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [attemptCheckLoading, setAttemptCheckLoading] = useState(true);
  const [existingAttempt, setExistingAttempt] =
    useState<ExistingAttempt | null>(null);

  const submissionStarted = useRef(false);
  const restoredRef = useRef(false);
  const answersRef = useRef<Record<string, number>>({});
  const endTimeRef = useRef<number | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const lastViolationAt = useRef(0);
  const violationsRef = useRef(0);
  const savedResultRef = useRef<ExamResult | null>(null);

  const storageKey = studentId
    ? `${STORAGE_PREFIX}:${studentId}:${examId}`
    : null;

  // Keep refs in sync so submit always sends the latest data (no stale closures).
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    endTimeRef.current = endTime;
  }, [endTime]);

  useEffect(() => {
    violationsRef.current = violations;
  }, [violations]);

  const flashNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3000);
  }, []);

  const registerViolation = useCallback(() => {
    const now = Date.now();
    if (now - lastViolationAt.current < 1000) return;
    lastViolationAt.current = now;
    setViolations((value) => value + 1);
  }, []);

  /* ----------------------------- Fullscreen ----------------------------- */

  const enterFullscreen = async () => {
    await document.documentElement.requestFullscreen();
    try {
      // Chromium: keeps Esc from silently dropping the student out of fullscreen.
      await (navigator as KeyboardLockNavigator).keyboard?.lock?.(["Escape"]);
    } catch {
      /* not supported – ignore */
    }
  };

  const startExam = async () => {
    try {
      setFullscreenError("");
      await enterFullscreen();

      if (exam && endTimeRef.current === null) {
        const end = Date.now() + exam.duration * 60 * 1000;
        setEndTime(end);
        setTimeLeft(exam.duration * 60);
      }

      setFullscreenWarning(false);
      setExamStarted(true);
    } catch (error) {
      console.error("Fullscreen error:", error);
      setFullscreenError(
        "Fullscreen is required. Please allow fullscreen mode in your browser and try again.",
      );
    }
  };

  const returnToFullscreen = async () => {
    try {
      setFullscreenError("");
      await enterFullscreen();
      setFullscreenWarning(false);
    } catch (error) {
      console.error("Could not restore fullscreen:", error);
      setFullscreenError(
        "Please use your browser's fullscreen option and try again.",
      );
    }
  };

  /* ------------------------------ Auth check ---------------------------- */

  useEffect(() => {
    let active = true;

    async function checkStudentSession() {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;

      if (error || !data.user) {
        await navigate({ to: "/academy/login" });
        return;
      }

      setStudentId(data.user.id);
      setAuthLoading(false);
    }

    void checkStudentSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  /* ------------------------------ Load exam ----------------------------- */

  useEffect(() => {
    if (!studentId) return;
    let active = true;

    async function loadExam() {
      setExamLoading(true);
      setExamError("");

      try {
        const { data: course, error: courseError } = await supabase
          .from("academy_courses")
          .select(
            "course_id, title, duration_minutes, passing_percentage, is_active",
          )
          .eq("course_id", examId)
          .eq("is_active", true)
          .maybeSingle();

        if (courseError) throw courseError;
        if (!course) {
          throw new Error("This assessment does not exist or is inactive.");
        }

        const { data: questionData, error: questionError } =
          await supabase.rpc("get_academy_exam_questions", {
            p_exam_id: examId,
          });

        if (questionError) throw questionError;

        const loadedQuestions = (questionData ?? []) as Question[];
        if (loadedQuestions.length === 0) {
          throw new Error(
            "No active questions are available for this assessment.",
          );
        }

        if (!active) return;

        setExam({
          course_id: course.course_id,
          title: course.title,
          duration: course.duration_minutes,
          passing_percentage: course.passing_percentage,
          questions: loadedQuestions,
        });
        setTimeLeft(course.duration_minutes * 60);
      } catch (error) {
        if (!active) return;
        console.error("Exam loading error:", error);
        setExamError(
          error instanceof Error
            ? error.message
            : "Unable to load this assessment.",
        );
      } finally {
        if (active) setExamLoading(false);
      }
    }

    void loadExam();
    return () => {
      active = false;
    };
  }, [studentId, examId]);

  /* ------------------------ Previous attempt check ---------------------- */

  useEffect(() => {
    if (!studentId) return;
    let active = true;

    async function checkPreviousAttempt() {
      setAttemptCheckLoading(true);

      const { data, error } = await supabase
        .from("academy_attempts")
        .select("id, exam_title, score_percentage, passed, submitted_at")
        .eq("student_id", studentId!)
        .eq("exam_id", examId)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Could not check previous attempt:", error);
      } else {
        setExistingAttempt(data as ExistingAttempt | null);
      }
      setAttemptCheckLoading(false);
    }

    void checkPreviousAttempt();
    return () => {
      active = false;
    };
  }, [studentId, examId]);

  /* ------------------- Restore an in-progress attempt ------------------- */

  useEffect(() => {
    if (
      restoredRef.current ||
      !exam ||
      !storageKey ||
      attemptCheckLoading ||
      existingAttempt
    ) {
      return;
    }
    restoredRef.current = true;

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;

      const saved = JSON.parse(raw) as SavedSession;
      if (typeof saved.endTime !== "number") return;

      const validIds = new Set(exam.questions.map((q) => q.id));
      const cleanAnswers: Record<string, number> = {};
      for (const [id, value] of Object.entries(saved.answers ?? {})) {
        if (validIds.has(id) && typeof value === "number") {
          cleanAnswers[id] = value;
        }
      }

      setAnswers(cleanAnswers);
      answersRef.current = cleanAnswers;
      setCurrentQuestion(
        Math.min(
          Math.max(0, Number(saved.current) || 0),
          exam.questions.length - 1,
        ),
      );
      setViolations(Number(saved.violations) || 0);
      setEndTime(saved.endTime);
      endTimeRef.current = saved.endTime;
      setTimeLeft(Math.max(0, Math.ceil((saved.endTime - Date.now()) / 1000)));
      setResumed(true);
    } catch (error) {
      console.error("Could not restore saved exam session:", error);
    }
  }, [exam, storageKey, attemptCheckLoading, existingAttempt]);

  /* ----------------------- Persist progress locally --------------------- */

  useEffect(() => {
    if (!storageKey || endTime === null || submitted) return;
    try {
      const payload: SavedSession = {
        endTime,
        answers,
        current: currentQuestion,
        violations,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      /* storage unavailable – exam still works */
    }
  }, [storageKey, endTime, answers, currentQuestion, violations, submitted]);

  /* -------------------------------- Timer ------------------------------- */

  useEffect(() => {
    if (endTime === null || submitted) return;

    // Based on a fixed end timestamp, so it can't drift or pause in background tabs.
    const tick = () =>
      setTimeLeft(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)));

    tick();
    const id = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [endTime, submitted]);

  /* ------------------------------- Submit ------------------------------- */

  const submitExam = useCallback(async () => {
    if (submissionStarted.current || !studentId || !exam) return;

    submissionStarted.current = true;
    setConfirmOpen(false);
    setSubmitted(true);
    setSaveStatus("saving");
    setSaveError("");

    const totalSeconds = exam.duration * 60;
    const end = endTimeRef.current;
    const remaining =
      end === null ? totalSeconds : Math.max(0, Math.ceil((end - Date.now()) / 1000));
    const timeTaken = Math.min(totalSeconds, Math.max(0, totalSeconds - remaining));

    // 1) Save the exam itself (skipped on retry if it already succeeded).
    let savedResult = savedResultRef.current;

    if (!savedResult) {
      const { data, error } = await supabase.rpc("submit_academy_exam", {
        p_exam_id: examId,
        p_answers: answersRef.current,
        p_time_taken_seconds: timeTaken,
      });

      if (error) {
        submissionStarted.current = false;
        setSaveStatus("error");
        setSaveError(error.message);
        return;
      }

      savedResult = data as ExamResult;
      savedResultRef.current = savedResult;
    }

    // 2) Record how many times the student left the exam screen.
    //    Retried a few times; a failure here never hides a saved result.
    let leaveLogged = false;
    for (let attempt = 0; attempt < 3 && !leaveLogged; attempt++) {
      const { error: leaveError } = await supabase.rpc(
        "record_academy_screen_leaves",
        {
          p_attempt_id: savedResult.attempt_id,
          p_screen_leave_count: violationsRef.current,
        },
      );

      if (leaveError) {
        console.error("Could not record screen leave count:", leaveError);
        await new Promise((resolve) => window.setTimeout(resolve, 600));
      } else {
        leaveLogged = true;
      }
    }

    setResult(savedResult);
    setAttemptId(savedResult.attempt_id);
    setSaveStatus("saved");
    setFullscreenWarning(false);

    if (storageKey) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    }

    try {
      (navigator as KeyboardLockNavigator).keyboard?.unlock?.();
    } catch {
      /* ignore */
    }

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (exitError) {
        console.error("Could not exit fullscreen:", exitError);
      }
    }
  }, [studentId, exam, examId, storageKey]);

  // Auto-submit the moment the clock hits zero.
  useEffect(() => {
    if (
      endTime !== null &&
      timeLeft === 0 &&
      !submitted &&
      !!studentId &&
      !!exam &&
      !existingAttempt &&
      !attemptCheckLoading
    ) {
      void submitExam();
    }
  }, [
    endTime,
    timeLeft,
    submitted,
    studentId,
    exam,
    existingAttempt,
    attemptCheckLoading,
    submitExam,
  ]);

  /* --------------------------- Exam integrity --------------------------- */

  const examActive = examStarted && !submitted;

  // Fullscreen exit detection.
  useEffect(() => {
    if (!examActive) return;

    const onChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenWarning(true);
        registerViolation();
      } else {
        setFullscreenWarning(false);
        setFullscreenError("");
      }
    };

    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [examActive, registerViolation]);

  // Lock down refresh, shortcuts, right-click, double-click, copy/paste, drag.
  useEffect(() => {
    if (!examActive) return;

    const modifierOnly = ["Control", "Meta", "Alt", "Shift"];

    const onKeyDown = (e: KeyboardEvent) => {
      if (modifierOnly.includes(e.key)) return;

      const mod = e.ctrlKey || e.metaKey;
      const isFunctionKey = /^F\d{1,2}$/.test(e.key);
      const isNavCombo =
        e.altKey && ["ArrowLeft", "ArrowRight", "Home"].includes(e.key);

      if (mod || isFunctionKey || isNavCombo || e.key === "ContextMenu") {
        e.preventDefault();
        e.stopPropagation();
        flashNotice("Keyboard shortcuts are disabled during the assessment.");
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        void navigator.clipboard?.writeText("").catch(() => undefined);
        flashNotice("Screenshots are not permitted during the assessment.");
      }
    };

    const block = (message: string) => (e: Event) => {
      e.preventDefault();
      flashNotice(message);
    };

    const onContextMenu = block("Right-click is disabled during the assessment.");
    const onDoubleClick = block("Double-click is disabled during the assessment.");
    const onClipboard = block("Copy and paste are disabled during the assessment.");
    const onSilentBlock = (e: Event) => e.preventDefault();

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const onBlur = () => registerViolation();

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("keyup", onKeyUp, true);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dblclick", onDoubleClick);
    document.addEventListener("copy", onClipboard);
    document.addEventListener("cut", onClipboard);
    document.addEventListener("paste", onClipboard);
    document.addEventListener("selectstart", onSilentBlock);
    document.addEventListener("dragstart", onSilentBlock);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("blur", onBlur);

    // Stop pull-to-refresh / overscroll bounce on touch devices.
    const prevHtml = document.documentElement.style.overscrollBehavior;
    const prevBody = document.body.style.overscrollBehavior;
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dblclick", onDoubleClick);
      document.removeEventListener("copy", onClipboard);
      document.removeEventListener("cut", onClipboard);
      document.removeEventListener("paste", onClipboard);
      document.removeEventListener("selectstart", onSilentBlock);
      document.removeEventListener("dragstart", onSilentBlock);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("blur", onBlur);
      document.documentElement.style.overscrollBehavior = prevHtml;
      document.body.style.overscrollBehavior = prevBody;
    };
  }, [examActive, flashNotice, registerViolation]);

  useEffect(
    () => () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    },
    [],
  );

  /* ------------------------------ Derived UI ---------------------------- */

  const answeredCount = Object.keys(answers).length;
  const score = result?.correct_answers ?? 0;
  const percentage = result?.score_percentage ?? 0;
  const passedExam = result?.passed ?? false;
  const isLowTime = timeLeft <= 60;

  const minutes = Math.floor(timeLeft / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (timeLeft % 60).toString().padStart(2, "0");

  /* -------------------------------- Screens ----------------------------- */

  if (authLoading || attemptCheckLoading || examLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-card px-5 py-4 shadow-sm">
          <Loader2 size={18} className="animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">
            {authLoading
              ? "Verifying your student account..."
              : attemptCheckLoading
                ? "Checking assessment eligibility..."
                : "Loading your assessment..."}
          </p>
        </div>
      </main>
    );
  }

  if (existingAttempt) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground sm:px-6">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-36 left-1/2 h-72 w-[38rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[130px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative w-full max-w-lg rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl sm:p-8"
        >
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <ShieldCheck size={28} />
          </div>

          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
            Attempt Recorded
          </p>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Assessment already completed
          </h1>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            SecStackHQ Academy allows a single verified attempt per course.
          </p>

          <div className="my-6 rounded-2xl border border-border/80 bg-background/80 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {existingAttempt.exam_title}
            </p>

            <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">
              {Number(existingAttempt.score_percentage)}%
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  existingAttempt.passed
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                {existingAttempt.passed ? "Passed" : "Not passed"}
              </span>
              <span className="text-xs text-muted-foreground">
                Submitted{" "}
                {new Date(existingAttempt.submitted_at).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/academy/exams"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold transition hover:bg-muted"
            >
              <ArrowLeft size={16} />
              All exams
            </Link>
            <Link
              to="/academy/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              Return to dashboard
              <ArrowRight size={16} />
            </Link>
          </div>
        </motion.div>
      </main>
    );
  }

  if (examError || !exam) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-7 text-center">
          <XCircle className="mx-auto text-red-500" size={36} />
          <h1 className="mt-4 text-xl font-bold">Assessment unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {examError || "This assessment could not be loaded."}
          </p>
          <Link
            to="/academy/exams"
            className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Back to assessments
          </Link>
        </div>
      </main>
    );
  }

  if (submitted) {
    const showScore = saveStatus === "saved" && result;

    return (
      <main className="relative min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-36 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-primary/8 blur-[130px]" />
        </div>

        <div className="relative mx-auto max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl sm:p-10"
          >
            {showScore ? (
              <>
                <div
                  className={`mx-auto mb-4 grid size-16 place-items-center rounded-2xl ring-1 ${
                    passedExam
                      ? "bg-emerald-500/10 text-emerald-500 ring-emerald-500/20"
                      : "bg-amber-500/10 text-amber-500 ring-amber-500/20"
                  }`}
                >
                  {passedExam ? (
                    <CheckCircle2 size={32} />
                  ) : (
                    <XCircle size={32} />
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                  <Sparkles size={12} />
                  Assessment Completed
                </span>

                <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {exam.title}
                </h1>

                <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
                  Your assessment result has been recorded.
                </p>

                <div className="my-7 rounded-2xl border border-border/80 bg-background/80 p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Final Score
                  </p>
                  <p className="mt-2 text-5xl font-extrabold tabular-nums tracking-tight sm:text-6xl">
                    {percentage}%
                  </p>
                  <p className="mt-2.5 text-sm font-medium text-muted-foreground">
                    {score} of {exam.questions.length} answers correct
                  </p>
                  <div className="mt-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                        passedExam
                          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {passedExam
                        ? "Passing Score Reached"
                        : "Below Passing Threshold"}
                    </span>
                  </div>
                </div>

                <p className="mb-6 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {passedExam
                    ? "Solid work. Your result is tied to your Academy profile."
                    : "Review the concepts and explore other tracks in your dashboard."}
                </p>

                <div className="flex flex-col justify-center gap-3 sm:flex-row">
                  <Link
                    to="/academy/exams"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold transition hover:bg-muted"
                  >
                    Back to assessments
                  </Link>
                  <Link
                    to="/academy/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                  >
                    Student dashboard
                    <ArrowRight size={16} />
                  </Link>
                </div>

                <div className="mt-6 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                  <p className="font-medium text-primary">
                    Saved to profile · Reference ID:{" "}
                    <span className="font-mono">{attemptId}</span>
                  </p>
                  <p className="mt-1.5">
                    Screen exits recorded:{" "}
                    <span className="font-semibold tabular-nums text-foreground">
                      {violations}
                    </span>
                  </p>
                </div>
              </>
            ) : saveStatus === "error" ? (
              <>
                <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-red-500/10 text-red-500 ring-1 ring-red-500/20">
                  <AlertTriangle size={32} />
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  We couldn&apos;t save your result
                </h1>
                <p className="mt-2 text-sm text-red-500">{saveError}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Your answers are still held on this page. Do not close it —
                  retry below.
                </p>
                <button
                  type="button"
                  onClick={() => void submitExam()}
                  className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  <RotateCcw size={14} />
                  Retry saving result
                </button>
              </>
            ) : (
              <div className="py-8">
                <Loader2
                  size={36}
                  className="mx-auto animate-spin text-primary"
                />
                <h1 className="mt-5 text-xl font-extrabold tracking-tight">
                  Submitting your assessment...
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Please keep this page open while your result is saved.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </main>
    );
  }

  if (!examStarted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground">
        <div className="w-full max-w-xl rounded-3xl border border-border bg-card p-7 text-center shadow-xl sm:p-10">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck size={32} />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            SecStackHQ Academy
          </p>

          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            {exam.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {resumed
              ? "Your attempt is still in progress. Your answers were saved and the timer kept running. Resume in fullscreen to continue."
              : "Your assessment must be completed in fullscreen mode. Keep the exam screen open until you submit your answers."}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-lg font-extrabold tabular-nums">
                {exam.questions.length}
              </p>
              <p className="text-[11px] text-muted-foreground">Questions</p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-lg font-extrabold tabular-nums">
                {resumed
                  ? `${minutes}:${seconds}`
                  : `${exam.duration} min`}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {resumed ? "Time left" : "Duration"}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-3">
              <p className="text-lg font-extrabold tabular-nums">
                {exam.passing_percentage}%
              </p>
              <p className="text-[11px] text-muted-foreground">To pass</p>
            </div>
          </div>

          <div className="my-6 space-y-3 rounded-2xl border border-border bg-background p-5 text-left text-sm">
            <p className="flex items-center gap-3">
              <ShieldCheck size={18} className="shrink-0 text-primary" />
              Fullscreen mode is required.
            </p>
            <p className="flex items-center gap-3">
              <Clock3 size={18} className="shrink-0 text-primary" />
              The timer starts when you begin and cannot be paused.
            </p>
            <p className="flex items-center gap-3">
              <Lock size={18} className="shrink-0 text-primary" />
              Refresh, shortcuts, right-click, copy and paste are disabled.
            </p>
            <p className="flex items-center gap-3">
              <Flag size={18} className="shrink-0 text-primary" />
              Leaving fullscreen or switching windows is recorded.
            </p>
          </div>

          {fullscreenError && (
            <p className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
              {fullscreenError}
            </p>
          )}

          <button
            type="button"
            onClick={() => void startExam()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
          >
            <ShieldCheck size={18} />
            {resumed ? "Resume Exam in Fullscreen" : "Start Exam in Fullscreen"}
          </button>
        </div>
      </main>
    );
  }

  const question = exam.questions[currentQuestion] ?? exam.questions[0]!;
  const unanswered = exam.questions.length - answeredCount;

  return (
    <main
      className="min-h-screen select-none bg-background text-foreground transition-colors duration-300"
      style={{ WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
    >
      {/* Transient notice */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 rounded-xl border border-amber-500/30 bg-card px-4 py-2.5 text-xs font-semibold text-amber-600 shadow-xl dark:text-amber-400"
        >
          {notice}
        </div>
      )}

      {/* Fullscreen required overlay */}
      {fullscreenWarning && saveStatus !== "saved" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 p-5 backdrop-blur-xl">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-7 text-center shadow-2xl">
            <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-red-500/10 text-red-500">
              <ShieldCheck size={32} />
            </div>

            <h2 className="mt-5 text-2xl font-extrabold">
              Fullscreen Required
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              You must remain in fullscreen mode throughout this assessment.
              Return to fullscreen to continue your exam.
            </p>

            <p className="mt-3 text-sm font-bold tabular-nums text-foreground">
              Time remaining: {minutes}:{seconds}
            </p>

            {fullscreenError && (
              <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
                {fullscreenError}
              </p>
            )}

            <button
              type="button"
              onClick={() => void returnToFullscreen()}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              <ShieldCheck size={18} />
              Return to Fullscreen
            </button>

            <p className="mt-4 text-xs text-muted-foreground">
              Your exam timer continues while fullscreen is inactive.
            </p>
          </div>
        </div>
      )}

      {/* Submit confirmation */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-background/80 p-5 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-7 text-center shadow-2xl">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Flag size={26} />
            </div>
            <h2 className="mt-4 text-xl font-extrabold">Submit assessment?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You answered {answeredCount} of {exam.questions.length}{" "}
              questions.
              {unanswered > 0 && (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {" "}
                  {unanswered} unanswered will be marked incorrect.
                </span>
              )}{" "}
              You can&apos;t change your answers after submitting.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold transition hover:bg-muted"
              >
                Keep working
              </button>
              <button
                type="button"
                onClick={() => void submitExam()}
                className="flex-1 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Submit now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Exam Top Bar */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight">
              {exam.title}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Question {currentQuestion + 1} of {exam.questions.length}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {violations > 0 && (
              <div
                title="Times you left fullscreen or switched windows"
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400"
              >
                <AlertTriangle size={14} />
                {violations}
              </div>
            )}

            <div
              role="timer"
              aria-live={isLowTime ? "polite" : "off"}
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums sm:text-sm ${
                isLowTime
                  ? "border-red-500/30 bg-red-500/10 text-red-500"
                  : "border-border/80 bg-card text-foreground"
              }`}
            >
              <Clock3
                size={15}
                className={
                  isLowTime ? "animate-pulse text-red-500" : "text-primary"
                }
              />
              <span>
                {minutes}:{seconds}
              </span>
            </div>

            {/* <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="hidden items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-2xs transition hover:bg-primary/90 sm:inline-flex"
            >
              <Flag size={13} />
              Submit
            </button> */}
          </div>
        </div>

        {/* Progress bar (answered questions) */}
        <div className="h-1 w-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{
              width: `${(answeredCount / exam.questions.length) * 100}%`,
            }}
          />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_270px]">
          {/* Active Question Card */}
          <motion.section
            key={currentQuestion}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-3xl border border-border/80 bg-card p-5 shadow-2xs sm:p-7 lg:p-8"
          >
            <div className="mb-5 flex items-center justify-between gap-2">
              <span className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                Question {currentQuestion + 1}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                Single choice
              </span>
            </div>

            <h1 className="text-lg font-bold leading-snug tracking-tight sm:text-2xl">
              {question.question}
            </h1>

            <div
              className="mt-6 space-y-2.5 sm:space-y-3"
              role="radiogroup"
              aria-label="Answer options"
            >
              {question.options.map((option, index) => {
                const selected = answers[question.id] === index;
                return (
                  <button
                    key={`${question.id}-${index}`}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setAnswers((previous) => ({
                        ...previous,
                        [question.id]: index,
                      }))
                    }
                    className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all sm:gap-4 sm:p-4 ${
                      selected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "border-border/80 bg-background/70 hover:border-primary/40 hover:bg-muted/50"
                    }`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-xl text-xs font-bold transition-colors sm:size-9 sm:text-sm ${
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-sm font-medium leading-snug">
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Stepper Controls */}
            <div className="mt-7 flex items-center justify-between gap-3 border-t border-border/80 pt-5">
              <button
                type="button"
                disabled={currentQuestion === 0}
                onClick={() => setCurrentQuestion((value) => value - 1)}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
              >
                <ArrowLeft size={15} />
                Previous
              </button>

              {currentQuestion < exam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentQuestion((value) => value + 1)}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-2xs transition hover:bg-primary/90 sm:text-sm"
                >
                  Next question
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-2xs transition hover:bg-primary/90 sm:text-sm"
                >
                  <Flag size={15} />
                  Submit assessment
                </button>
              )}
            </div>
          </motion.section>

          {/* Question Navigator Sidebar */}
          <aside className="h-fit rounded-3xl border border-border/80 bg-card p-5 shadow-2xs lg:sticky lg:top-20">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Question navigator</h2>
              <span className="text-xs font-semibold tabular-nums text-primary">
                {answeredCount}/{exam.questions.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Jump directly to any question.
            </p>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {exam.questions.map((q, index) => {
                const isCurrent = currentQuestion === index;
                const isAnswered = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQuestion(index)}
                    aria-label={`Question ${index + 1}${isAnswered ? ", answered" : ""}`}
                    className={`grid h-9 place-items-center rounded-xl border text-xs font-bold tabular-nums transition ${
                      isCurrent
                        ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                        : isAnswered
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border/80 bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-5 space-y-2 border-t border-border/80 pt-4 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-xs bg-primary" />
                <span>Current</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-xs border border-primary/50 bg-primary/15" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-xs border border-border bg-background" />
                <span>Unanswered</span>
              </div>
            </div>

            {/* <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-primary-foreground sm:text-sm"
            >
              <Flag size={14} />
              Submit assessment
            </button> */}
          </aside>
        </div>

        <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-border/70 pt-5 text-xs text-muted-foreground sm:flex-row">
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-primary" />
            <span>Result linked to your signed-in student account</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <GraduationCap size={14} className="text-primary" />
            <span>SecStackHQ Academy</span>
          </div>
        </footer>
      </div>
    </main>
  );
}