// Client-safe assignment data functions.
// This file must NOT import from lib/data/assignments.ts or lib/supabase/server —
// both pull in next/headers which is server-only.
// Import from here in "use client" components; import from assignments.ts in RSC.

import type { SupabaseClient } from "@supabase/supabase-js";

// ── Shared types (duplicated from assignments.ts to avoid the server import) ──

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

// ── Client-side function ───────────────────────────────────────────────────────

/**
 * Fetches per-student submission rows for an assignment.
 * Takes a browser Supabase client so SubmissionsList can reuse its real-time
 * channel without creating a second client.
 * Throws on any DB error.
 */
export async function getSubmissionsForAssignment(
  supabase: SupabaseClient,
  assignmentId: string
): Promise<StudentSubmission[]> {
  const [assignedResult, recitationsResult] = await Promise.all([
    supabase
      .from("assignment_students")
      .select("student_id")
      .eq("assignment_id", assignmentId),
    supabase
      .from("recitations")
      .select(
        "id, student_id, assignment_id, audio_url, submitted_at, is_latest, transcription, transcription_status, transcription_error, verse_feedback, feedback(id, accuracy, notes)"
      )
      .eq("assignment_id", assignmentId)
      .order("submitted_at", { ascending: false }),
  ]);

  if (assignedResult.error)
    throw new Error(`Failed to load assigned students: ${assignedResult.error.message}`);
  if (recitationsResult.error)
    throw new Error(`Failed to load recitations: ${recitationsResult.error.message}`);

  const studentIds = (assignedResult.data ?? []).map((r) => r.student_id);
  if (!studentIds.length) return [];

  const profilesResult = await supabase
    .from("profiles")
    .select("id, first_name, last_name, email")
    .in("id", studentIds);

  if (profilesResult.error)
    throw new Error(`Failed to load profiles: ${profilesResult.error.message}`);

  const recitations = recitationsResult.data ?? [];

  return (profilesResult.data ?? []).map((profile) => {
    const studentRecitations = recitations.filter((r) => r.student_id === profile.id);
    const latest =
      studentRecitations.find((r) => r.is_latest) ?? studentRecitations[0] ?? null;

    const toRow = (rec: (typeof recitations)[number]): SubmissionRow => ({
      id: rec.id,
      student_id: rec.student_id,
      assignment_id: rec.assignment_id,
      audio_url: rec.audio_url,
      submitted_at: rec.submitted_at,
      is_latest: rec.is_latest,
      transcription: rec.transcription ?? null,
      transcription_status: (rec.transcription_status as SubmissionRow["transcription_status"]) ?? null,
      transcription_error: rec.transcription_error ?? null,
      verse_feedback: rec.verse_feedback as VerseFeedback[] | null,
      feedback: normaliseFeedback(rec.feedback),
      student_name: `${profile.first_name} ${profile.last_name}`,
      student_email: profile.email as string,
    });

    return {
      student_id: profile.id as string,
      student_name: `${profile.first_name} ${profile.last_name}`,
      student_email: profile.email as string,
      submissions: studentRecitations.map(toRow),
      latest_submission: latest ? toRow(latest) : null,
      has_submitted: studentRecitations.length > 0,
    };
  });
}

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
