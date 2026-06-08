"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createClientComponentClient } from "@/lib/supabase/client"
import { TaleemLogo } from "@/components/taleem-logo"
import { Plus, Trash2 } from "lucide-react"
import { dynamicAccent } from "@/lib/accent-utils"
import NewClassModal from "./new-class-modal"
import { DeleteClassModal } from "@/components/ui/delete-class-modal"
import type { ClassWithStudentCount } from "@/lib/data/classes"

export default function ClassesClient({
  initialClasses,
  teacherId,
  profile,
}: {
  initialClasses: ClassWithStudentCount[]
  teacherId: string
  profile: { first_name: string | null; last_name: string | null; email: string; role: string }
}) {
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [deleteModalData, setDeleteModalData] = useState<{
    isOpen: boolean
    class: ClassWithStudentCount | null
  }>({ isOpen: false, class: null })
  const [isDeleting, setIsDeleting] = useState(false)

  const refresh = () => router.refresh()

  const handleCreateClass = async (classData: Record<string, unknown>) => {
    const supabase = createClientComponentClient()
    const { error } = await supabase.from("classes").insert({
      ...classData,
      teacher_id: teacherId,
    })
    if (error) throw new Error(error.message)
    setIsModalOpen(false)
    refresh()
  }

  const handleDeleteConfirm = async () => {
    if (!deleteModalData.class) return
    setIsDeleting(true)
    try {
      const supabase = createClientComponentClient()
      const { error } = await supabase
        .from("classes")
        .delete()
        .eq("id", deleteModalData.class.id)
      if (error) throw new Error(error.message)
      setDeleteModalData({ isOpen: false, class: null })
      refresh()
    } catch (err) {
      console.error("Error deleting class:", err)
      alert("Failed to delete class. Please try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <TaleemLogo className={`h-8 w-auto ${dynamicAccent.icon.primary} mr-2`} />
            <h1 className="text-2xl font-bold text-foreground">My Classes</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700">
              {profile.first_name && profile.last_name
                ? `${profile.first_name} ${profile.last_name}`
                : profile.email}{" "}
              ({profile.role})
            </span>
            <Link href="/dashboard" className={`text-sm ${dynamicAccent.link.primary}`}>
              Dashboard
            </Link>
            <Link href="/profile" className={`text-sm ${dynamicAccent.link.primary}`}>
              My Profile
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-xl font-semibold">Your Classes</h2>
          <button
            onClick={() => setIsModalOpen(true)}
            className={`${dynamicAccent.button.primary} px-4 py-2 rounded-md text-sm font-medium flex items-center`}
          >
            <Plus className="h-4 w-4 mr-1" />
            Create New Class
          </button>
        </div>

        {initialClasses.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-gray-400">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No classes</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new class.</p>
            <div className="mt-6">
              <button
                onClick={() => setIsModalOpen(true)}
                className={`${dynamicAccent.button.primary} px-4 py-2 rounded-md text-sm font-medium flex items-center mx-auto`}
              >
                <Plus className="h-4 w-4 mr-1" />
                Create New Class
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {initialClasses.map((classItem) => (
              <div key={classItem.id} className="bg-white overflow-hidden shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900">{classItem.name}</h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-600">Grade: {classItem.grade_level}</p>
                    <p className="text-sm text-gray-600">{classItem.description}</p>
                  </div>
                  <div className="mt-4 flex items-center text-sm text-gray-500">
                    <svg
                      className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                    </svg>
                    <span>
                      {classItem.student_count}{" "}
                      {classItem.student_count === 1 ? "Student" : "Students"}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-col sm:flex-row gap-2">
                    <Link
                      href={`/classes/${classItem.id}`}
                      className="text-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 flex-1"
                    >
                      View Class
                    </Link>
                    <Link
                      href={`/assignments/new?class=${classItem.id}`}
                      className="text-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 flex-1"
                    >
                      Create Assignment
                    </Link>
                  </div>
                  <div className="mt-2">
                    <button
                      onClick={() => setDeleteModalData({ isOpen: true, class: classItem })}
                      className="w-full text-center px-4 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete Class
                    </button>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500">Class Code: {classItem.class_code}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <NewClassModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateClass}
      />

      <DeleteClassModal
        isOpen={deleteModalData.isOpen}
        onClose={() => setDeleteModalData({ isOpen: false, class: null })}
        onConfirm={handleDeleteConfirm}
        className={deleteModalData.class?.name ?? ""}
        studentCount={deleteModalData.class?.student_count ?? 0}
        isDeleting={isDeleting}
      />
    </div>
  )
}
