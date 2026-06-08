import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getAssignmentForTeacher, getAssignmentDetailContext } from "@/lib/data/assignments"
import { AssignmentDetailClient } from "./assignment-detail-client"
import type { AssignmentRow, ClassStudent } from "./assignment-detail-client"

export default async function AssignmentDetailsPage({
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

  const assignment = await getAssignmentForTeacher(assignmentId, user.id)
  if (!assignment) notFound()

  const { className, submissionCount, classStudents, assignedStudentIds } =
    await getAssignmentDetailContext(assignmentId, assignment.class_id!)

  const assignmentRow: AssignmentRow = {
    id: assignment.id,
    title: assignment.title,
    surah: assignment.surah,
    surah_name: assignment.surah_name,
    start_ayah: assignment.start_ayah,
    end_ayah: assignment.end_ayah,
    due_date: assignment.due_date,
    class_id: assignment.class_id,
    teacher_id: assignment.teacher_id,
  }

  return (
    <AssignmentDetailClient
      assignment={assignmentRow}
      className={className}
      submissionCount={submissionCount}
      studentCount={assignedStudentIds.length}
      classStudents={classStudents as ClassStudent[]}
      assignedStudentIds={assignedStudentIds}
    />
  )
}
