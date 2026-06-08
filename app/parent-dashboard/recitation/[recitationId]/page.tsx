import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import RecitationFeedbackClient from "./recitation-feedback-client"

export default async function ParentRecitationFeedbackPage({
  params,
}: {
  params: Promise<{ recitationId: string }>
}) {
  const { recitationId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  // Verify parent role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (!profile || profile.role !== "parent") redirect("/dashboard")

  // Fetch recitation with nested joins
  const { data: recitationData, error: recitationError } = await supabase
    .from("recitations")
    .select(`
      id, assignment_id, student_id, submitted_at, audio_url, is_latest, verse_feedback,
      feedback(id, accuracy, notes),
      assignments(id, title, surah, surah_name, start_ayah, end_ayah, due_date, class_id, classes(id, name))
    `)
    .eq("id", recitationId)
    .single()

  if (recitationError || !recitationData) notFound()

  // Fetch student profile + verify parent-child link in parallel
  const [studentResult, linkResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name, email")
      .eq("id", String(recitationData.student_id))
      .single(),
    supabase
      .from("parent_child_link")
      .select("child_id")
      .eq("parent_id", user.id)
      .eq("child_id", String(recitationData.student_id))
      .single(),
  ])

  if (linkResult.error || !linkResult.data) notFound() // no access
  if (studentResult.error || !studentResult.data) notFound()

  const feedback = Array.isArray(recitationData.feedback)
    ? recitationData.feedback[0] ?? null
    : recitationData.feedback ?? null

  const assignment = Array.isArray(recitationData.assignments)
    ? recitationData.assignments[0] ?? null
    : recitationData.assignments ?? null

  return (
    <RecitationFeedbackClient
      recitation={{
        id: recitationData.id,
        submitted_at: recitationData.submitted_at,
        audio_url: recitationData.audio_url,
        verse_feedback: recitationData.verse_feedback,
      }}
      assignment={assignment}
      feedback={feedback}
      student={studentResult.data}
    />
  )
}
