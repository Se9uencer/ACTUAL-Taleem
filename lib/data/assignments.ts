import { createClient } from "@/lib/supabase/server";
import { isPastDuePST } from "@/lib/date-utils";
import type { Assignment } from "@/types";

// ── Supplemental types ─────────────────────────────────────────────────────────

export type AssignmentStatus = "pending" | "completed" | "overdue";

export type RecitationFeedback = {
  id: string;
  accuracy: number;
  notes: string | null;
};

export type VerseFeedback = {
  surah: number;
  ayah: number;
  expectedText: string;
  transcribedText: string;
  normalizedExpected: string;
  normalizedTranscribed: string;
  accuracy: number;
  differences: { position: number; expected: string; transcribed: string }[];
  feedback: string;
};

export type LatestRecitation = {
  id: string;
  assignment_id: string;
  submitted_at: string;
  audio_url: string;
  is_latest: boolean;
  feedback: RecitationFeedback | null;
};

/** Assignment enriched with the student's latest recitation + computed status. */
export type StudentAssignment = Assignment & {
  classes: { id: string; name: string; grade_level: string | null } | null;
  recitation: LatestRecitation | null;
  status: AssignmentStatus;
  feedback: RecitationFeedback | null;
};

export type SubmissionRow = {
  id: string;
  student_id: string;
  assignment_id: string;
  audio_url: string;
  submitted_at: string;
  is_latest: boolean;
  transcription: string | null;
  transcription_status: "pending" | "completed" | "error" | null;
  transcription_error: string | null;
  verse_feedback: VerseFeedback[] | null;
  feedback: RecitationFeedback | null;
  student_name: string;
  student_email: string;
};

export type StudentSubmission = {
  student_id: string;
  student_name: string;
  student_email: string;
  submissions: SubmissionRow[];
  latest_submission: SubmissionRow | null;
  has_submitted: boolean;
};

export type AssignmentDetailContext = {
  className: string;
  submissionCount: number;
  classStudents: { id: string; first_name: string; last_name: string }[];
  assignedStudentIds: string[];
};

export type AssignmentWithCounts = Assignment & {
  submission_count: number;
  student_count: number;
};

// ── Server-side functions ──────────────────────────────────────────────────────

/**
 * All assignments for a class, with submission and student counts in two
 * batched queries instead of 2×N individual ones.
 * Replaces the Promise.all(map) in classes/[id]/assignments-list.tsx.
 * Throws on DB error.
 */
export async function getAssignmentsWithCounts(
  classId: string
): Promise<AssignmentWithCounts[]> {
  const supabase = await createClient();

  const { data: assignmentsData, error: assignmentsError } = await supabase
    .from("assignments")
    .select("*")
    .eq("class_id", classId)
    .order("due_date", { ascending: false });

  if (assignmentsError)
    throw new Error(`Failed to load assignments: ${assignmentsError.message}`);

  const assignments = assignmentsData ?? [];
  if (assignments.length === 0) return [];

  const assignmentIds = assignments.map((a) => a.id);

  const [submissionsResult, studentsResult] = await Promise.all([
    supabase
      .from("recitations")
      .select("assignment_id")
      .in("assignment_id", assignmentIds),
    supabase
      .from("assignment_students")
      .select("assignment_id, profiles!inner(role)")
      .in("assignment_id", assignmentIds)
      .eq("profiles.role", "student"),
  ]);

  const submissionCount = (submissionsResult.data ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.assignment_id] = (acc[row.assignment_id] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const studentCount = (studentsResult.data ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.assignment_id] = (acc[row.assignment_id] ?? 0) + 1;
      return acc;
    },
    {}
  );

  return assignments.map((a) => ({
    ...a,
    submission_count: submissionCount[a.id] ?? 0,
    student_count: studentCount[a.id] ?? 0,
  }));
}

/**
 * All assignments for a student, enriched with their latest recitation and
 * a computed status (pending / completed / overdue).
 *
 * Replaces the 4-step inline fetch in app/assignments/page.tsx.
 * Throws on any DB error so the RSC error boundary can catch it.
 */
export async function getStudentAssignments(
  studentId: string
): Promise<StudentAssignment[]> {
  const supabase = await createClient();

  // Step 1: assignment IDs assigned to this student
  const { data: assignmentStudents, error: asError } = await supabase
    .from("assignment_students")
    .select("assignment_id")
    .eq("student_id", studentId);

  if (asError) throw new Error(`Failed to load assignments: ${asError.message}`);
  if (!assignmentStudents?.length) return [];

  const assignmentIds = assignmentStudents.map((r) => r.assignment_id);

  // Step 2 & 3: assignments + recitations in parallel
  const [assignmentsResult, recitationsResult] = await Promise.all([
    supabase
      .from("assignments")
      .select("*, classes(id, name, grade_level)")
      .in("id", assignmentIds)
      .order("due_date", { ascending: false }),

    supabase
      .from("recitations")
      .select("id, assignment_id, submitted_at, audio_url, is_latest, feedback(id, accuracy, notes)")
      .eq("student_id", studentId)
      .in("assignment_id", assignmentIds),
  ]);

  if (assignmentsResult.error)
    throw new Error(`Failed to load assignment details: ${assignmentsResult.error.message}`);

  // Step 4: build a map of assignmentId → latest recitation
  const recitationMap = new Map<string, LatestRecitation>();
  for (const rec of recitationsResult.data ?? []) {
    const existing = recitationMap.get(rec.assignment_id);
    // prefer is_latest flag; otherwise keep the most recently submitted
    if (!existing || rec.is_latest || rec.submitted_at > existing.submitted_at) {
      recitationMap.set(rec.assignment_id, {
        id: rec.id,
        assignment_id: rec.assignment_id,
        submitted_at: rec.submitted_at,
        audio_url: rec.audio_url,
        is_latest: rec.is_latest,
        feedback: normaliseFeedback(rec.feedback),
      });
    }
  }

  // Step 5: enrich each assignment
  return (assignmentsResult.data ?? []).map((assignment) => {
    const recitation = recitationMap.get(assignment.id) ?? null;
    const status: AssignmentStatus = recitation
      ? "completed"
      : isPastDuePST(assignment.due_date)
      ? "overdue"
      : "pending";

    return {
      ...assignment,
      classes: normaliseJoin(assignment.classes),
      recitation,
      status,
      feedback: recitation?.feedback ?? null,
    };
  });
}

/**
 * Single assignment row, ownership-verified for the given teacherId.
 * Returns null if not found or not owned — caller decides 404 vs redirect.
 */
export async function getAssignmentForTeacher(
  assignmentId: string,
  teacherId: string
): Promise<Assignment | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select("*")
    .eq("id", assignmentId)
    .single();

  if (error || !data) return null;
  if (data.teacher_id !== teacherId) return null;
  return data;
}

/**
 * All context needed to render the teacher's assignment detail page:
 * class name, submission count, class students, assigned student IDs.
 *
 * Replaces the Promise.all block in app/assignments/[id]/page.tsx.
 * Throws on any DB error.
 */
export async function getAssignmentDetailContext(
  assignmentId: string,
  classId: string
): Promise<AssignmentDetailContext> {
  const supabase = await createClient();

  const [classResult, submissionsResult, classStudentsResult, assignedResult] =
    await Promise.all([
      supabase.from("classes").select("name").eq("id", classId).single(),
      supabase
        .from("recitations")
        .select("*", { count: "exact", head: true })
        .eq("assignment_id", assignmentId),
      supabase
        .from("class_students")
        .select("profiles!inner(id, first_name, last_name)")
        .eq("class_id", classId),
      supabase
        .from("assignment_students")
        .select("student_id")
        .eq("assignment_id", assignmentId),
    ]);

  if (classResult.error)
    throw new Error(`Failed to load class: ${classResult.error.message}`);

  const classStudents = (classStudentsResult.data ?? [])
    .map((row) => {
      const p = row.profiles;
      return Array.isArray(p) ? p[0] ?? null : p;
    })
    .filter((p): p is { id: string; first_name: string; last_name: string } => p != null);

  return {
    className: classResult.data?.name ?? "",
    submissionCount: submissionsResult.count ?? 0,
    classStudents,
    assignedStudentIds: (assignedResult.data ?? []).map((r) => r.student_id),
  };
}

// ── Internal helpers ───────────────────────────────────────────────────────────

function normaliseFeedback(raw: unknown): RecitationFeedback | null {
  if (!raw) return null;
  const f = Array.isArray(raw) ? raw[0] : raw;
  if (!f || typeof f !== "object") return null;
  const obj = f as Record<string, unknown>;
  return {
    id: obj.id as string,
    accuracy: obj.accuracy as number,
    notes: (obj.notes as string) ?? null,
  };
}

function normaliseJoin<T>(raw: unknown): T | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return (raw[0] as T) ?? null;
  return raw as T;
}
