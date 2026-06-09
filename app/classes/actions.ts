"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

function generateClassCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 9; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export async function createClass(classData: {
  name: string
  description: string
  grade_level: string
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  // Generate a unique class code
  let classCode = generateClassCode()
  for (let i = 0; i < 10; i++) {
    const { data: existing } = await supabase
      .from("classes")
      .select("id")
      .eq("class_code", classCode)
      .single()
    if (!existing) break
    classCode = generateClassCode()
  }

  const { error } = await supabase.from("classes").insert({
    name: classData.name.trim(),
    description: classData.description?.trim() || null,
    grade_level: classData.grade_level,
    teacher_id: user.id,
    class_code: classCode,
    status: "active",
  })

  if (error) throw new Error(error.message)

  revalidatePath("/classes")
}

export async function deleteClass(classId: string) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { error } = await supabase
    .from("classes")
    .delete()
    .eq("id", classId)
    .eq("teacher_id", user.id)

  if (error) throw new Error(error.message)

  revalidatePath("/classes")
}
