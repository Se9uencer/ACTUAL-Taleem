"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import AuthenticatedLayout from "@/components/authenticated-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  BookOpen, Calendar, Clock, ArrowLeft, Headphones, BarChart2,
  FileText, AlertTriangle, ChevronDown, ChevronUp,
} from "lucide-react"
import { formatDatePST } from "@/lib/date-utils"
import { RecitationAudioPlayer } from "@/components/recitation-audio-player"

function generateAssignmentTitle(surahName: string, startAyah: number, endAyah: number) {
  const surahNameOnly = surahName.replace(/^\d+\.\s+/, "").split(" (")[0]
  if (startAyah === endAyah) return `${surahNameOnly} - Ayah ${startAyah}`
  return `${surahNameOnly} - Ayahs ${startAyah}-${endAyah}`
}

function getAverageVerseAccuracy(verseFeedback: any[] | undefined, fallback: number | undefined) {
  if (Array.isArray(verseFeedback) && verseFeedback.length > 0) {
    const avg = verseFeedback.reduce((s, v) => s + (typeof v.accuracy === "number" ? v.accuracy : 0), 0) / verseFeedback.length
    return Math.round(avg * 10000) / 100
  }
  return typeof fallback === "number" ? Math.round(fallback * 10000) / 100 : 0
}

function getAccuracyColor(accuracy: number) {
  if (accuracy >= 0.9) return "text-success"
  if (accuracy >= 0.7) return "text-info"
  if (accuracy >= 0.5) return "text-warning"
  return "text-destructive"
}

function getAccuracyBadge(accuracy: number) {
  if (accuracy >= 0.9) return <Badge className="bg-success/20 text-success">Excellent</Badge>
  if (accuracy >= 0.7) return <Badge className="bg-info/20 text-info">Good</Badge>
  if (accuracy >= 0.5) return <Badge className="bg-warning/20 text-warning">Needs Practice</Badge>
  return <Badge variant="destructive">Requires Attention</Badge>
}

export default function FeedbackClient({
  assignment,
  recitation,
  feedback,
}: {
  assignment: any
  recitation: any
  feedback: { id: string; accuracy: number; notes: string | null } | null
}) {
  const router = useRouter()
  const [showDetails, setShowDetails] = useState(false)

  let verseFeedback = recitation.verse_feedback
  if (typeof verseFeedback === "string") {
    try { verseFeedback = JSON.parse(verseFeedback) } catch {}
  }

  const avgAccuracy = getAverageVerseAccuracy(verseFeedback, feedback?.accuracy)

  return (
    <AuthenticatedLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.push("/assignments")} className="mb-4 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Assignments
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Recitation Feedback</h1>
          <p className="text-muted-foreground mt-1">Review your performance and feedback for this assignment</p>
        </div>

        <div className="space-y-6">
          {/* Assignment Details */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-xl">Assignment Details</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <BookOpen className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-medium text-foreground">
                      {assignment.title ||
                        (assignment.surah_name && assignment.start_ayah && assignment.end_ayah
                          ? generateAssignmentTitle(assignment.surah_name, assignment.start_ayah, assignment.end_ayah)
                          : assignment.surah)}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {assignment.surah_name?.split(" (")[0].replace(/^\d+\.\s+/, "") || assignment.surah}
                      {assignment.start_ayah && assignment.end_ayah && (
                        <>, Ayahs {assignment.start_ayah}-{assignment.end_ayah}</>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-medium text-foreground">Due Date</h3>
                    <p className="text-sm text-muted-foreground mt-1">{formatDatePST(assignment.due_date)}</p>
                  </div>
                </div>
                {assignment.classes && (
                  <div className="flex items-start gap-3">
                    <BookOpen className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <h3 className="font-medium text-foreground">Class</h3>
                      <p className="text-sm text-muted-foreground mt-1">{assignment.classes.name}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <h3 className="font-medium text-foreground">Submitted</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {formatDatePST(recitation.submitted_at, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audio */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-xl">Your Recitation</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center">
                <div className="bg-primary/10 p-3 rounded-full mr-4">
                  <Headphones className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  {recitation.audio_url && (
                    <RecitationAudioPlayer storagePath={recitation.audio_url} className="w-full" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Feedback */}
          {feedback ? (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-xl">Feedback Analysis</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="font-medium text-foreground mb-2 flex items-center">
                      <BarChart2 className="h-5 w-5 mr-2 text-primary" />
                      Accuracy Score
                    </h3>
                    <div className="flex items-center mb-2">
                      <div className="flex-1 mr-4">
                        <div className="h-4 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${avgAccuracy}%` }} />
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-foreground">{avgAccuracy}%</div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {avgAccuracy >= 90 ? "Excellent! Your recitation is very accurate."
                        : avgAccuracy >= 70 ? "Good job! Mostly accurate with a few areas for improvement."
                        : avgAccuracy >= 50 ? "Some inaccuracies. Focus on the highlighted areas."
                        : "Needs significant improvement. Consider more practice."}
                    </p>
                  </div>
                  {feedback.notes && (
                    <div>
                      <h3 className="font-medium text-foreground mb-2 flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-primary" />
                        Teacher Notes
                      </h3>
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <p className="text-foreground">{feedback.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No Feedback Available</h3>
                <p className="text-muted-foreground mb-4">Feedback is not available yet. Please check back later.</p>
              </CardContent>
            </Card>
          )}

          {/* Verse Analysis — only interactive part */}
          {verseFeedback && Array.isArray(verseFeedback) && (
            <Card>
              <CardHeader className="cursor-pointer" onClick={() => setShowDetails(!showDetails)}>
                <CardTitle className="text-xl flex items-center justify-between">
                  <span>Detailed Verse Analysis</span>
                  {showDetails ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </CardTitle>
                <p className="text-sm text-muted-foreground">Click to {showDetails ? "hide" : "show"} verse-by-verse breakdown</p>
              </CardHeader>
              {showDetails && (
                <CardContent>
                  <div className="space-y-4">
                    {verseFeedback.map((verse: any, index: number) => (
                      <div key={index} className={`border rounded-lg p-4 ${verse.isMissing ? "border-red-200 bg-red-50" : ""}`}>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold">
                            Verse {verse.ayah}
                            {verse.accuracy !== undefined && (
                              <span className={`ml-2 text-sm ${getAccuracyColor(verse.accuracy)}`}>
                                ({Math.round(verse.accuracy * 100)}%)
                              </span>
                            )}
                          </h4>
                          {verse.isMissing ? (
                            <Badge variant="destructive" className="bg-red-100 text-red-800">
                              <AlertTriangle className="h-3 w-3 mr-1" />Missing
                            </Badge>
                          ) : (
                            verse.accuracy !== undefined && getAccuracyBadge(verse.accuracy)
                          )}
                        </div>
                        {!verse.isMissing && (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <h5 className="font-medium text-gray-700 mb-1">Expected:</h5>
                                <p className="bg-green-50 p-2 rounded text-right" dir="rtl">{verse.expectedText}</p>
                              </div>
                              <div>
                                <h5 className="font-medium text-gray-700 mb-1">What you recited:</h5>
                                <p className="bg-blue-50 p-2 rounded text-right" dir="rtl">{verse.transcribedText}</p>
                              </div>
                            </div>
                            {verse.differences?.length > 0 && (
                              <div className="mt-3 bg-yellow-50 p-2 rounded">
                                <ul className="text-sm space-y-1">
                                  {verse.differences.map((diff: any, i: number) => (
                                    <li key={i} className="text-gray-700">
                                      • Word {diff.position}: Expected &quot;{diff.expected}&quot; → Heard &quot;{diff.transcribed}&quot;
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-end">
            <Button variant="outline" onClick={() => router.push("/assignments")} className="order-2 sm:order-1">
              Back to Assignments
            </Button>
            <Button onClick={() => router.push(`/recitations/new?assignment=${assignment.id}`)} className="order-1 sm:order-2">
              Submit New Recitation
            </Button>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  )
}
