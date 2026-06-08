"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { TaleemLogo } from "@/components/taleem-logo"
import { FormattedCodeInput } from "@/components/ui/formatted-code-input"
import { createClientComponentClient } from "@/lib/supabase/client"
import { useAuth } from "@/contexts/auth-context"

export default function JoinClassPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const [classCode, setClassCode] = useState("")
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const router = useRouter()

  // Role check — middleware already blocks unauthenticated users
  if (!authLoading && profile && profile.role !== "student") {
    setError("Only students can join classes")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!classCode.trim()) {
      setError("Please enter a class code")
      return
    }

    if (!user) return

    setJoining(true)
    setError(null)
    setSuccess(null)

    try {
      const supabase = createClientComponentClient()

      const { data: classData, error: classError } = await supabase
        .from("classes")
        .select("*")
        .eq("class_code", classCode.trim())
        .single()

      if (classError) {
        if (classError.code === "PGRST116") {
          throw new Error("Invalid class code. Please check and try again.")
        }
        throw new Error(`Failed to find class: ${classError.message}`)
      }

      if (!classData) throw new Error("Class not found")

      // Check if already enrolled
      const { data: existingEnrollment, error: enrollmentCheckError } = await supabase
        .from("class_students")
        .select("*")
        .eq("class_id", classData.id)
        .eq("student_id", user.id)
        .single()

      if (existingEnrollment) throw new Error("You are already enrolled in this class")

      if (enrollmentCheckError && enrollmentCheckError.code !== "PGRST116") {
        throw new Error(`Failed to check enrollment: ${enrollmentCheckError.message}`)
      }

      const { error: joinError } = await supabase.from("class_students").insert({
        class_id: classData.id,
        student_id: user.id,
        joined_at: new Date().toISOString(),
      })

      if (joinError) throw new Error(`Error joining class: ${joinError.message}`)

      setSuccess(`Successfully joined ${classData.name}!`)
      setClassCode("")
      setTimeout(() => router.push("/dashboard"), 2000)
    } catch (error: any) {
      console.error("Error joining class:", error)
      setError(error.message)
    } finally {
      setJoining(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <TaleemLogo className="h-12 w-auto text-primary mb-4" />
        <div className="w-16 h-1 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary animate-pulse"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <TaleemLogo className="h-8 w-auto text-primary mr-2" />
            <h1 className="text-2xl font-bold text-foreground">Join a Class</h1>
          </div>
          <div className="flex items-center space-x-4">
            {profile && (
              <span className="text-sm text-muted-foreground">
                {profile.email} ({profile.role})
              </span>
            )}
            <Link href="/dashboard" className="text-sm text-primary hover:text-primary/80">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-card shadow rounded-lg p-6">
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
              <p>{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-success/10 text-success rounded-md">
              <p>{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="classCode" className="block text-sm font-medium text-muted-foreground">
                  Class Code
                </label>
                <FormattedCodeInput
                  id="classCode"
                  value={classCode}
                  onChange={setClassCode}
                  format="class-code-nodash"
                  placeholder="ABC123XYZ"
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Enter the class code provided by your teacher (no dashes needed)
                </p>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Link
                  href="/dashboard"
                  className="px-4 py-2 border border-border rounded-md shadow-sm text-sm font-medium text-muted-foreground bg-background hover:bg-muted"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={joining || !classCode.trim()}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 disabled:opacity-50"
                >
                  {joining ? "Joining..." : "Join Class"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
