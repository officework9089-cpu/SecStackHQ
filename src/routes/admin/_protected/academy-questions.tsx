
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  BookOpen,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
  X,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute(
  "/admin/_protected/academy-questions"
)({
  head: () => ({
    meta: [{ title: "Academy Questions — SecStackHQ Admin" }],
  }),
  component: AcademyQuestionsPage,
});

type Question = {
  id: string;
  exam_id: string;
  question_text: string;
  options: string[];
  correct_option: number;
  explanation: string | null;
  topic: string | null;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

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

const EMPTY_COURSE_FORM = {
  course_id: "",
  title: "",
  description: "",
  category: "Development",
  icon: "Code",
  duration_minutes: 20,
  total_questions: 5,
  passing_percentage: 60,
  is_active: true,
};

const EXAMS = [
  { id: "web-development", title: "Web Development" },
  { id: "database-management", title: "Database Management" },
  { id: "cybersecurity", title: "Cybersecurity" },
  { id: "python", title: "Python Programming" },
  { id: "software-engineering", title: "Software Engineering" },
  { id: "artificial-intelligence", title: "Artificial Intelligence" },
];

const EMPTY_FORM = {
  exam_id: "web-development",
  question_text: "",
  options: ["", "", "", ""],
  correct_option: 0,
  explanation: "",
  topic: "General",
  difficulty: "medium" as "easy" | "medium" | "hard",
  marks: 1,
  sort_order: 1,
  is_active: true,
};

function AcademyQuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedExam, setSelectedExam] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [courses, setCourses] = useState<Course[]>([]);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseSaving, setCourseSaving] = useState(false);

  const [courseForm, setCourseForm] = useState(EMPTY_COURSE_FORM);
  const loadCourses = useCallback(async () => {
    const { data, error } = await supabase
      .from("academy_courses")
      .select("*")
      .order("title", { ascending: true });

    if (error) {
      toast.error("Could not load courses: " + error.message);
      return;
    }

    setCourses((data ?? []) as Course[]);
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("academy_questions")
      .select("*")
      .order("exam_id", { ascending: true })
      .order("sort_order", { ascending: true });

    if (error) {
      toast.error("Could not load questions: " + error.message);
      setQuestions([]);
    } else {
      setQuestions((data ?? []) as Question[]);
    }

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
        await Promise.all([loadQuestions(), loadCourses()]);
      }
    }

    void initialize();

    return () => {
      mounted = false;
    };
  }, [loadQuestions, loadCourses]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const matchesExam =
        selectedExam === "all" || question.exam_id === selectedExam;

      const searchText = search.toLowerCase().trim();
      const matchesSearch =
        !searchText ||
        question.question_text.toLowerCase().includes(searchText) ||
        (question.topic ?? "").toLowerCase().includes(searchText);

      return matchesExam && matchesSearch;
    });
  }, [questions, selectedExam, search]);

  const activeCount = questions.filter((q) => q.is_active).length;

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      exam_id: selectedExam === "all" ? "web-development" : selectedExam,
      sort_order: questions.length + 1,
    });
    setShowForm(true);
  };

  const openEditForm = (question: Question) => {
    setEditingId(question.id);
    setForm({
      exam_id: question.exam_id,
      question_text: question.question_text,
      options: [...question.options],
      correct_option: question.correct_option,
      explanation: question.explanation ?? "",
      topic: question.topic ?? "General",
      difficulty: question.difficulty,
      marks: question.marks,
      sort_order: question.sort_order,
      is_active: question.is_active,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateOption = (index: number, value: string) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, i) =>
        i === index ? value : option
      ),
    }));
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.question_text.trim()) {
      toast.error("Please enter the question.");
      return;
    }

    if (form.options.some((option) => !option.trim())) {
      toast.error("Please fill in all four answer options.");
      return;
    }

    if (!Number.isInteger(form.marks) || form.marks < 1) {
      toast.error("Marks must be a positive whole number.");
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error("Your session has expired. Please sign in again.");
      setSaving(false);
      return;
    }

    const payload = {
      exam_id: form.exam_id,
      question_text: form.question_text.trim(),
      options: form.options.map((option) => option.trim()),
      correct_option: form.correct_option,
      explanation: form.explanation.trim(),
      topic: form.topic.trim() || "General",
      difficulty: form.difficulty,
      marks: form.marks,
      sort_order: form.sort_order,
      is_active: form.is_active,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
        .from("academy_questions")
        .update(payload)
        .eq("id", editingId)
      : await supabase
        .from("academy_questions")
        .insert({ ...payload, created_by: user.id });

    setSaving(false);

    if (result.error) {
      toast.error("Could not save question: " + result.error.message);
      return;
    }

    toast.success(editingId ? "Question updated." : "Question added.");
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await loadQuestions();
  };

  const handleDelete = async (question: Question) => {
    const confirmed = window.confirm(
      "Delete this question permanently? This cannot be undone."
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("academy_questions")
      .delete()
      .eq("id", question.id);

    if (error) {
      toast.error("Could not delete question: " + error.message);
      return;
    }

    toast.success("Question deleted.");
    await loadQuestions();
  };

  const toggleActive = async (question: Question) => {
    const { error } = await supabase
      .from("academy_questions")
      .update({
        is_active: !question.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", question.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(
      question.is_active ? "Question deactivated." : "Question activated."
    );
    await loadQuestions();
  };

  const openCreateCourse = () => {
    setEditingCourseId(null);
    setCourseForm(EMPTY_COURSE_FORM);
    setShowCourseModal(true);
  };

  const openEditCourse = (course: Course) => {
    setEditingCourseId(course.course_id);

    setCourseForm({
      course_id: course.course_id,
      title: course.title,
      description: course.description ?? "",
      category: course.category ?? "Development",
      icon: course.icon ?? "Code",
      duration_minutes: course.duration_minutes,
      total_questions: course.total_questions,
      passing_percentage: course.passing_percentage,
      is_active: course.is_active,
    });

    setShowCourseModal(true);
  };

  const handleSaveCourse = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const courseId = courseForm.course_id.trim().toLowerCase();

    if (!courseForm.title.trim() || !courseId) {
      toast.error("Course title and course ID are required.");
      return;
    }

    if (
      !Number.isInteger(courseForm.duration_minutes) ||
      courseForm.duration_minutes < 1 ||
      !Number.isInteger(courseForm.total_questions) ||
      courseForm.total_questions < 1 ||
      !Number.isInteger(courseForm.passing_percentage) ||
      courseForm.passing_percentage < 1 ||
      courseForm.passing_percentage > 100
    ) {
      toast.error("Please enter valid course settings.");
      return;
    }

    setCourseSaving(true);

    const payload = {
      course_id: courseId,
      title: courseForm.title.trim(),
      description: courseForm.description.trim(),
      category: courseForm.category.trim(),
      icon: courseForm.icon.trim(),
      duration_minutes: courseForm.duration_minutes,
      total_questions: courseForm.total_questions,
      passing_percentage: courseForm.passing_percentage,
      is_active: courseForm.is_active,
      updated_at: new Date().toISOString(),
    };

    const result = editingCourseId
      ? await supabase
        .from("academy_courses")
        .update(payload)
        .eq("course_id", editingCourseId)
      : await supabase
        .from("academy_courses")
        .insert(payload);

    setCourseSaving(false);

    if (result.error) {
      toast.error("Could not save course: " + result.error.message);
      return;
    }

    toast.success(
      editingCourseId ? "Course updated successfully." : "Course created successfully."
    );

    setShowCourseModal(false);
    setEditingCourseId(null);
    setCourseForm(EMPTY_COURSE_FORM);

    await loadCourses();
  };

  const toggleCourseActive = async (course: Course) => {
    const { error } = await supabase
      .from("academy_courses")
      .update({
        is_active: !course.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("course_id", course.course_id);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(
      course.is_active ? "Course deactivated." : "Course activated."
    );

    await loadCourses();
  };

  const getExamTitle = (examId: string) =>
    courses.find((course) => course.course_id === examId)?.title ?? examId;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading Academy questions...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-border bg-card p-8 text-center">
        <XCircle className="mx-auto mb-3 h-10 w-10 text-destructive" />
        <h1 className="text-xl font-bold">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is not authorized to manage Academy questions.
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
            <BookOpen className="h-4 w-4" />
            Academy Management
          </div>
          <h1 className="font-['Sora'] text-2xl font-bold tracking-tight">
            Question Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, organize, and manage Academy assessment questions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateCourse}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2f6bff] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2f6bff]/90"
        >
          <Plus className="h-4 w-4" />
          Manage Courses
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Questions",
            value: questions.length,
            icon: ClipboardList,
          },
          {
            label: "Active Questions",
            value: activeCount,
            icon: CheckCircle2,
          },
          {
            label: "Inactive Questions",
            value: questions.length - activeCount,
            icon: XCircle,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <div className="rounded-lg bg-[#2f6bff]/10 p-2 text-[#2f6bff]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold">{stat.value}</p>
            </div>
          );
        })}
      </div>
      {/* Course Management Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="font-['Sora'] text-xl font-bold">
                  {editingCourseId ? "Update Course" : "Manage Academy Courses"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create and manage your assessment courses.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCourseModal(false)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
              {/* Course Form */}
              <form onSubmit={handleSaveCourse} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Course Title *
                    </label>
                    <input
                      required
                      value={courseForm.title}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, title: e.target.value })
                      }
                      placeholder="e.g. Web Development"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Course ID *
                    </label>
                    <input
                      required
                      disabled={!!editingCourseId}
                      value={courseForm.course_id}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          course_id: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "-"),
                        })
                      }
                      placeholder="e.g. web-development"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm disabled:opacity-60"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Use a unique ID without spaces.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Category
                    </label>
                    <input
                      value={courseForm.category}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, category: e.target.value })
                      }
                      placeholder="Development"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Icon Name
                    </label>
                    <input
                      value={courseForm.icon}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, icon: e.target.value })
                      }
                      placeholder="Code"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={courseForm.description}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Describe what students will learn or be assessed on..."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={courseForm.duration_minutes}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          duration_minutes: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Total Questions
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={courseForm.total_questions}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          total_questions: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Passing Percentage
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={courseForm.passing_percentage}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          passing_percentage: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={courseForm.is_active}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        is_active: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#2f6bff]"
                  />
                  Make course available to students
                </label>

                <div className="flex flex-wrap gap-3 border-t border-border pt-4">
                  <button
                    type="submit"
                    disabled={courseSaving}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2f6bff] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2f6bff]/90 disabled:opacity-60"
                  >
                    {courseSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {courseSaving
                      ? "Saving..."
                      : editingCourseId
                        ? "Update Course"
                        : "Create Course"}
                  </button>

                  {editingCourseId && (
                    <button
                      type="button"
                      onClick={openCreateCourse}
                      className="rounded-lg border border-border px-4 py-2.5 text-sm hover:bg-accent"
                    >
                      New Course
                    </button>
                  )}
                </div>
              </form>

              {/* Existing Courses */}
              <div className="space-y-3 border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-['Sora'] font-semibold">
                    Existing Courses
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {courses.length} course(s)
                  </span>
                </div>

                {courses.map((course) => (
                  <div
                    key={course.course_id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold">{course.title}</h4>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${course.is_active
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-muted text-muted-foreground"
                            }`}
                        >
                          {course.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {course.course_id} · {course.duration_minutes} min ·{" "}
                        {course.total_questions} questions · Pass:{" "}
                        {course.passing_percentage}%
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleCourseActive(course)}
                        className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent"
                      >
                        {course.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditCourse(course)}
                        className="rounded-lg border border-border p-2 text-[#2f6bff] hover:bg-[#2f6bff]/10"
                        aria-label={`Edit ${course.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {courses.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No courses found. Create your first course above.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit form */}
      {showForm && (
        <section className="rounded-xl border border-[#2f6bff]/30 bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-['Sora'] text-lg font-semibold">
                {editingId ? "Edit Question" : "Create New Question"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Enter the question and configure its correct answer.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
              aria-label="Close form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Course / Exam
                </label>
                <select
                  value={form.exam_id}
                  onChange={(e) =>
                    setForm({ ...form, exam_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                >
                  {courses
                    .filter((course) => course.is_active)
                    .map((course) => (
                      <option key={course.course_id} value={course.course_id}>
                        {course.title}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Topic
                </label>
                <input
                  value={form.topic}
                  onChange={(e) =>
                    setForm({ ...form, topic: e.target.value })
                  }
                  placeholder="e.g. HTML, React, SQL"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Question Text *
              </label>
              <textarea
                required
                rows={3}
                value={form.question_text}
                onChange={(e) =>
                  setForm({ ...form, question_text: e.target.value })
                }
                placeholder="Enter your assessment question..."
                className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm outline-none focus:border-[#2f6bff]"
              />
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold">
                  Answer Options *
                </label>
                <span className="text-xs text-muted-foreground">
                  Select the correct answer below.
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {form.options.map((option, index) => (
                  <div
                    key={index}
                    className={`rounded-lg border p-3 ${form.correct_option === index
                      ? "border-[#2f6bff] bg-[#2f6bff]/5"
                      : "border-border"
                      }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-xs font-semibold text-muted-foreground">
                        OPTION {String.fromCharCode(65 + index)}
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="radio"
                          name="correct_option"
                          checked={form.correct_option === index}
                          onChange={() =>
                            setForm({ ...form, correct_option: index })
                          }
                          className="accent-[#2f6bff]"
                        />
                        Correct answer
                      </label>
                    </div>

                    <input
                      required
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                      placeholder={`Enter option ${String.fromCharCode(65 + index)}`}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-[#2f6bff]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Explanation
              </label>
              <textarea
                rows={2}
                value={form.explanation}
                onChange={(e) =>
                  setForm({ ...form, explanation: e.target.value })
                }
                placeholder="Explain why this answer is correct..."
                className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm outline-none focus:border-[#2f6bff]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Difficulty
                </label>
                <select
                  value={form.difficulty}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      difficulty: e.target.value as typeof form.difficulty,
                    })
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Marks
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={form.marks}
                  onChange={(e) =>
                    setForm({ ...form, marks: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm({ ...form, sort_order: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="h-4 w-4 accent-[#2f6bff]"
              />
              Make this question active for assessments
            </label>

            <div className="flex flex-wrap gap-3 border-t border-border pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2f6bff] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2f6bff]/90 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Question"
                    : "Save Question"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filters */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search question or topic..."
              className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#2f6bff]"
            />
          </div>

          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2.5 text-sm md:w-64"
          >
            <option value="all">All Courses</option>
            {EXAMS.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadQuestions()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-accent"
          >
            <RotateCcw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </section>

      {/* Question list */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-['Sora'] text-base font-semibold">
            Question Bank
          </h2>
          <span className="text-xs text-muted-foreground">
            {filteredQuestions.length} question(s)
          </span>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <h3 className="font-semibold">No questions found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a new question or change your search filters.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2f6bff] px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Add First Question
            </button>
          </div>
        ) : (
          filteredQuestions.map((question, index) => (
            <article
              key={question.id}
              className="rounded-xl border border-border bg-card p-4 transition hover:border-[#2f6bff]/40 sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#2f6bff]/10 px-2 py-1 text-xs font-semibold text-[#2f6bff]">
                      {getExamTitle(question.exam_id)}
                    </span>
                    <span className="rounded-md bg-accent px-2 py-1 text-xs text-muted-foreground">
                      {question.topic || "General"}
                    </span>
                    <span className="rounded-md bg-accent px-2 py-1 text-xs capitalize text-muted-foreground">
                      {question.difficulty}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {question.marks} mark(s)
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold leading-6">
                    <span className="mr-2 text-muted-foreground">
                      #{index + 1}
                    </span>
                    {question.question_text}
                  </h3>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {question.options.map((option, optionIndex) => (
                      <div
                        key={optionIndex}
                        className={`rounded-lg border px-3 py-2 text-xs ${optionIndex === question.correct_option
                          ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-600"
                          : "border-border text-muted-foreground"
                          }`}
                      >
                        <span className="mr-2 font-semibold">
                          {String.fromCharCode(65 + optionIndex)}.
                        </span>
                        {option}
                        {optionIndex === question.correct_option && (
                          <CheckCircle2 className="ml-2 inline h-3.5 w-3.5" />
                        )}
                      </div>
                    ))}
                  </div>

                  {question.explanation && (
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">
                      <strong>Explanation:</strong> {question.explanation}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${question.is_active
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-muted text-muted-foreground"
                      }`}
                  >
                    {question.is_active ? "Active" : "Inactive"}
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleActive(question)}
                      className="rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent"
                    >
                      {question.is_active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditForm(question)}
                      className="rounded-lg border border-border p-2 text-[#2f6bff] hover:bg-[#2f6bff]/10"
                      aria-label="Edit question"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(question)}
                      className="rounded-lg border border-border p-2 text-destructive hover:bg-destructive/10"
                      aria-label="Delete question"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
