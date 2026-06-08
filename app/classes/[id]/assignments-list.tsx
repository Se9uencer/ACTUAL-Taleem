"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarIcon, CheckCircleIcon, XCircleIcon, ClockIcon, UsersIcon, Trash2Icon } from "lucide-react"
import { formatDatePST, isPastDuePST } from "@/lib/date-utils"
import { useAssignmentDeletion } from "@/hooks/use-assignment-deletion"
import { DeleteAssignmentModal } from "@/components/ui/delete-assignment-modal"
import { dynamicAccent } from "@/lib/accent-utils"
import type { AssignmentWithCounts } from "@/lib/data/assignments"

export default function AssignmentsList({
  initialAssignments,
  classId,
}: {
  initialAssignments: AssignmentWithCounts[]
  classId: string
}) {
  const [assignments, setAssignments] = useState<AssignmentWithCounts[]>(initialAssignments)
  const [deleteModalData, setDeleteModalData] = useState<{
    isOpen: boolean
    assignment: AssignmentWithCounts | null
  }>({ isOpen: false, assignment: null })
  const { deleteAssignment, isDeleting } = useAssignmentDeletion()

  const handleDeleteClick = (assignment: AssignmentWithCounts) => {
    setDeleteModalData({ isOpen: true, assignment })
  }

  const handleDeleteConfirm = async () => {
    const assignment = deleteModalData.assignment
    if (!assignment) return

    // Optimistically remove from UI
    const originalAssignments = [...assignments]
    setAssignments(prev => prev.filter(a => a.id !== assignment.id))

    // Attempt deletion
    const success = await deleteAssignment(assignment.id)

    if (success) {
      setDeleteModalData({ isOpen: false, assignment: null })
    } else {
      // Restore the assignment if deletion failed
      setAssignments(originalAssignments)
      setDeleteModalData({ isOpen: false, assignment: null })
    }
  }

  const handleDeleteCancel = () => {
    if (!isDeleting) {
      setDeleteModalData({ isOpen: false, assignment: null })
    }
  }

  // Helper function to generate assignment title
  const generateAssignmentTitle = (surahName: string, startAyah: number, endAyah: number) => {
    if (!surahName) return "Assignment"

    // Extract just the surah name without the number and parentheses
    const surahNameOnly = surahName.replace(/^\d+\.\s+/, "").split(" (")[0]

    if (startAyah === endAyah) {
      return `${surahNameOnly} - Ayah ${startAyah}`
    }
    return `${surahNameOnly} - Ayahs ${startAyah}-${endAyah}`
  }

  if (assignments.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 mb-4">No assignments created for this class yet.</p>
        <Link
          href={`/assignments/new?class=${classId}`}
          className={`${dynamicAccent.button.primary} px-4 py-2 rounded-md text-sm font-medium`}
        >
          Create First Assignment
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {assignments.map((assignment) => {
        const assignmentTitle = assignment.title ||
          (assignment.surah_name && assignment.start_ayah && assignment.end_ayah
            ? generateAssignmentTitle(assignment.surah_name, assignment.start_ayah, assignment.end_ayah)
            : assignment.surah)

        return (
          <div
            key={assignment.id}
            className={`border rounded-lg p-4 ${
              isPastDuePST(assignment.due_date!) ? "bg-gray-50 border-gray-300" : "bg-white"
            }`}
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-medium text-lg">
                  {assignmentTitle}
                </h4>
                <p className="text-gray-600 text-sm mt-1">
                  {assignment.surah_name ? (
                    <>
                      Surah: {assignment.surah_name.split(" (")[0].replace(/^\d+\.\s+/, "")}
                      {assignment.start_ayah && assignment.end_ayah && (
                        <>
                          , Ayahs: {assignment.start_ayah}-{assignment.end_ayah}
                        </>
                      )}
                    </>
                  ) : (
                    <>Surah: {assignment.surah}</>
                  )}
                </p>
              </div>
              <div className="flex flex-col items-end">
                <div className="flex items-center">
                  <CalendarIcon className="h-4 w-4 text-gray-500 mr-1" />
                  <span className="text-sm text-gray-600">Due: {formatDatePST(assignment.due_date!)}</span>
                </div>
                <div
                  className={`flex items-center mt-1 ${
                    isPastDuePST(assignment.due_date!) ? "text-red-600" : "text-green-600"
                  }`}
                >
                  {isPastDuePST(assignment.due_date!) ? (
                    <XCircleIcon className="h-4 w-4 mr-1" />
                  ) : (
                    <ClockIcon className="h-4 w-4 mr-1" />
                  )}
                  <span className="text-xs">{isPastDuePST(assignment.due_date!) ? "Past due" : "Active"}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <CheckCircleIcon className="h-4 w-4 text-green-500 mr-1" />
                  <span className="text-sm text-gray-600">{assignment.submission_count || 0} submissions</span>
                </div>
                <div className="flex items-center">
                  <UsersIcon className={`h-4 w-4 ${dynamicAccent.icon.primary} mr-1`} />
                  <span className="text-sm text-gray-600">
                    {assignment.student_count || 0} students assigned
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Link
                  href={`/assignments/${assignment.id}`}
                  className={`${dynamicAccent.link.primary} text-sm font-medium`}
                >
                  View Details
                </Link>
                <button
                  onClick={() => handleDeleteClick(assignment)}
                  disabled={isDeleting}
                  className="text-red-600 hover:text-red-800 text-sm font-medium flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Delete assignment"
                >
                  <Trash2Icon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )
      })}

      {deleteModalData.assignment && (
        <DeleteAssignmentModal
          isOpen={deleteModalData.isOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          assignmentTitle={
            deleteModalData.assignment.title ||
            (deleteModalData.assignment.surah_name && deleteModalData.assignment.start_ayah && deleteModalData.assignment.end_ayah
              ? generateAssignmentTitle(deleteModalData.assignment.surah_name, deleteModalData.assignment.start_ayah, deleteModalData.assignment.end_ayah)
              : deleteModalData.assignment.surah) ||
            "Assignment"
          }
          submissionCount={deleteModalData.assignment.submission_count || 0}
          studentCount={deleteModalData.assignment.student_count || 0}
          isDeleting={isDeleting}
        />
      )}
    </div>
  )
}
