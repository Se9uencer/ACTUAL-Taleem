import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import AuthenticatedLayout from "@/components/authenticated-layout"
import { getStudentAssignments } from "@/lib/data/assignments"
import AssignmentsClient from "./assignments-client"

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; message?: string }>
}) {
  const { tab, message } = await searchParams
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

  const assignments = await getStudentAssignments(user.id)

  const validTabs = ["all", "pending", "completed", "overdue"]
  const initialTab = tab && validTabs.includes(tab) ? tab : "all"

  return (
    <AuthenticatedLayout>
      <AssignmentsClient
        assignments={assignments}
        initialTab={initialTab}
        successMessage={message}
      />
    </AuthenticatedLayout>
  )
}
