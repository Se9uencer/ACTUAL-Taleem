import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import FeedbackClient from "./feedback-client"

export default async function AssignmentFeedbackPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: assignmentId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  // Verify student role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (!profile || profile.role !== "student") redirect("/dashboard")

  // Verify assignment is assigned to this student
  const { data: assignmentStudent } = await supabase
    .from("assignment_students")
    .select("assignment_id")
    .eq("assignment_id", assignmentId)
    .eq("student_id", user.id)
    .single()

  if (!assignmentStudent) notFound()

  // Fetch assignment + latest recitation with feedback in parallel
  const [assignmentResult, recitationResult] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, surah, surah_name, start_ayah, end_ayah, due_date, class_id, classes(id, name, grade_level)")
      .eq("id", assignmentId)
      .single(),
    supabase
      .from("recitations")
      .select("id, assignment_id, submitted_at, audio_url, is_latest, verse_feedback, feedback(id, accuracy, notes)")
      .eq("assignment_id", assignmentId)
      .eq("student_id", user.id)
      .eq("is_latest", true)
      .single(),
  ])

  if (assignmentResult.error || !assignmentResult.data) notFound()
  if (recitationResult.error || !recitationResult.data) notFound()

  const feedback = Array.isArray(recitationResult.data.feedback)
    ? recitationResult.data.feedback[0] ?? null
    : recitationResult.data.feedback ?? null

  return (
    <FeedbackClient
      assignment={assignmentResult.data}
      recitation={recitationResult.data}
      feedback={feedback}
    />
  )
}
