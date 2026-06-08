import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getClassesWithStudentCounts } from "@/lib/data/classes"
import ClassesClient from "./classes-client"

export default async function ClassesPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, first_name, last_name, email")
    .eq("id", user.id)
    .single()

  if (!profile) redirect("/login")
  if (profile.role !== "teacher") redirect("/dashboard")

  const classes = await getClassesWithStudentCounts(user.id)

  return (
    <ClassesClient
      initialClasses={classes}
      teacherId={user.id}
      profile={profile}
    />
  )
}
