"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RecitationAudioPlayer } from "@/components/recitation-audio-player"
import {
  BookOpen,
  CheckCircle,
  Clock,
  FileText,
  Headphones,
  AlertCircle,
  ChevronRight,
  BarChart2,
  RefreshCw,
} from "lucide-react"
import { formatDatePST } from "@/lib/date-utils"
import type { StudentAssignment } from "@/lib/data/assignments"

function getAverageVerseAccuracy(
  verseFeedback: any[] | undefined,
  fallback: number | undefined
) {
  if (Array.isArray(verseFeedback) && verseFeedback.length > 0) {
    const avg =
      verseFeedback.reduce(
        (sum, v) => sum + (typeof v.accuracy === "number" ? v.accuracy : 0),
        0
      ) / verseFeedback.length
    return Math.round(avg * 10000) / 100
  }
  return typeof fallback === "number" ? Math.round(fallback * 10000) / 100 : 0
}

function generateAssignmentTitle(
  surahName: string,
  startAyah: number,
  endAyah: number
) {
  const surahNameOnly = surahName.replace(/^\d+\.\s+/, "").split(" (")[0]
  if (startAyah === endAyah) return `${surahNameOnly} - Ayah ${startAyah}`
  return `${surahNameOnly} - Ayahs ${startAyah}-${endAyah}`
}

function StatusBadge({ status }: { status: StudentAssignment["status"] }) {
  if (status === "completed")
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success/20 text-success">
        <CheckCircle className="w-3 h-3 mr-1" />
        Completed
      </span>
    )
  if (status === "overdue")
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-destructive/20 text-destructive">
        <AlertCircle className="w-3 h-3 mr-1" />
        Overdue
      </span>
    )
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-info/20 text-info">
      <Clock className="w-3 h-3 mr-1" />
      Pending
    </span>
  )
}

export default function AssignmentsClient({
  assignments,
  initialTab,
  successMessage,
}: {
  assignments: StudentAssignment[]
  initialTab: string
  successMessage?: string
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState(initialTab)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (successMessage) toast.success(successMessage)
  }, [successMessage])

  const handleRefresh = async () => {
    setRefreshing(true)
    router.refresh()
    // router.refresh() is synchronous in terms of triggering — give it a moment
    setTimeout(() => setRefreshing(false), 800)
  }

  const filtered =
    activeTab === "all"
      ? assignments
      : assignments.filter((a) => a.status === activeTab)

  const count = (status: string) =>
    status === "all"
      ? assignments.length
      : assignments.filter((a) => a.status === status).length

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View and manage all your Quran recitation assignments
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          className="mt-2 md:mt-0"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <Tabs
        defaultValue={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <div className="bg-card border rounded-lg p-1 inline-block">
          <TabsList className="grid grid-cols-4 w-full md:w-auto">
            <TabsTrigger value="all" className="px-4 py-2">
              All ({count("all")})
            </TabsTrigger>
            <TabsTrigger value="pending" className="px-4 py-2">
              Pending ({count("pending")})
            </TabsTrigger>
            <TabsTrigger value="completed" className="px-4 py-2">
              Completed ({count("completed")})
            </TabsTrigger>
            <TabsTrigger value="overdue" className="px-4 py-2">
              Overdue ({count("overdue")})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value={activeTab} className="space-y-6">
          {filtered.length === 0 ? (
            <div className="bg-card border rounded-lg p-8 text-center">
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                No assignments found
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto mb-6">
                {activeTab === "all"
                  ? "You don't have any assignments yet. Your teacher will assign work to you soon."
                  : activeTab === "pending"
                  ? "You don't have any pending assignments."
                  : activeTab === "completed"
                  ? "You haven't completed any assignments yet."
                  : "You don't have any overdue assignments. Keep up the good work!"}
              </p>
              {activeTab !== "pending" && count("pending") > 0 && (
                <Button onClick={() => setActiveTab("pending")} variant="outline">
                  View Pending Assignments
                </Button>
              )}
            </div>
          ) : (
            filtered.map((assignment) => (
              <Card key={assignment.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6 border-b border-border">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-2">
                          <div className="mt-1">
                            <BookOpen className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-foreground">
                              {assignment.title ||
                                (assignment.surah_name &&
                                assignment.start_ayah &&
                                assignment.end_ayah
                                  ? generateAssignmentTitle(
                                      assignment.surah_name,
                                      assignment.start_ayah,
                                      assignment.end_ayah
                                    )
                                  : assignment.surah)}
                            </h3>
                            <div className="mt-1 text-sm text-muted-foreground">
                              {(assignment.classes as any)?.name && (
                                <span className="inline-block mr-3">
                                  Class: {(assignment.classes as any).name}
                                </span>
                              )}
                              <span className="inline-block">
                                Due: {formatDatePST(assignment.due_date!)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="text-sm text-foreground">
                            <span className="font-medium">Surah:</span>{" "}
                            {assignment.surah_name
                              ? assignment.surah_name
                                  .split(" (")[0]
                                  .replace(/^\d+\.\s+/, "")
                              : assignment.surah}
                            {assignment.start_ayah && assignment.end_ayah && (
                              <>
                                ,{" "}
                                <span className="font-medium">Ayahs:</span>{" "}
                                {assignment.start_ayah}-{assignment.end_ayah}
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-start md:items-end gap-2">
                        <StatusBadge status={assignment.status} />
                        {assignment.status === "completed" ? (
                          <Link
                            href={`/assignments/${assignment.id}/feedback`}
                            className="inline-flex items-center text-sm font-medium text-primary hover:text-primary/80"
                          >
                            View Feedback
                            <ChevronRight className="ml-1 h-4 w-4" />
                          </Link>
                        ) : (
                          <Link
                            href={`/recitations/new?assignment=${assignment.id}`}
                            className="inline-flex items-center text-sm font-medium text-primary hover:text-primary/80"
                          >
                            {assignment.status === "overdue"
                              ? "Submit Late"
                              : "Submit Recitation"}
                            <ChevronRight className="ml-1 h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {assignment.status === "completed" && assignment.recitation && (
                    <div className="p-6 bg-muted/30">
                      <h4 className="text-sm font-medium text-foreground mb-3">
                        Your Submission
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-center">
                          <div className="bg-primary/10 p-2 rounded-full mr-3">
                            <Headphones className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-foreground mb-1">
                              Recitation Audio
                            </p>
                            {assignment.recitation.audio_url && (
                              <RecitationAudioPlayer
                                storagePath={assignment.recitation.audio_url}
                                className="w-full h-10 max-w-md"
                              />
                            )}
                          </div>
                        </div>

                        {assignment.feedback && (
                          <div className="flex items-start">
                            <div className="bg-primary/10 p-2 rounded-full mr-3 mt-1">
                              <BarChart2 className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm text-foreground mb-1">
                                Feedback Summary
                              </p>
                              <div className="flex items-center mb-2">
                                <div className="text-sm font-medium mr-2">
                                  Accuracy:
                                </div>
                                <div className="bg-muted h-2 rounded-full flex-1 max-w-xs">
                                  <div
                                    className="bg-primary h-2 rounded-full"
                                    style={{
                                      width: `${getAverageVerseAccuracy(
                                        undefined,
                                        assignment.feedback.accuracy
                                      )}%`,
                                    }}
                                  />
                                </div>
                                <div className="ml-2 text-sm">
                                  {getAverageVerseAccuracy(
                                    undefined,
                                    assignment.feedback.accuracy
                                  )}
                                  %
                                </div>
                              </div>
                              {assignment.feedback.notes && (
                                <p className="text-sm text-muted-foreground">
                                  {assignment.feedback.notes}
                                </p>
                              )}
                              <Link
                                href={`/assignments/${assignment.id}/feedback`}
                                className="text-sm font-medium text-primary hover:text-primary/80 mt-2 inline-block"
                              >
                                View Detailed Feedback
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
