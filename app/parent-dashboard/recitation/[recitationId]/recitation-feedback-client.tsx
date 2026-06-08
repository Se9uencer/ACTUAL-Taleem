"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  BookOpen, Calendar, Clock, ArrowLeft, Headphones, BarChart2,
  FileText, AlertTriangle, ChevronDown, ChevronUp, Star, TrendingUp, Award, Target,
} from "lucide-react"
import { formatDatePST } from "@/lib/date-utils"
import { RecitationAudioPlayer } from "@/components/recitation-audio-player"

function generateAssignmentTitle(surahName: string, startAyah: number, endAyah: number) {
  const surahNameOnly = surahName.replace(/^\d+\.\s+/, "").split(" (")[0]
  if (startAyah === endAyah) return `${surahNameOnly} - Ayah ${startAyah}`
  return `${surahNameOnly} - Ayahs ${startAyah}-${endAyah}`
}

function getAccuracyColor(accuracy: number) {
  if (accuracy >= 0.9) return "text-success"
  if (accuracy >= 0.7) return "text-info"
  if (accuracy >= 0.5) return "text-warning"
  return "text-destructive"
}

function getAccuracyBadge(accuracy: number) {
  if (accuracy >= 0.9) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>
  if (accuracy >= 0.7) return <Badge className="bg-blue-100 text-blue-800">Good</Badge>
  if (accuracy >= 0.5) return <Badge className="bg-yellow-100 text-yellow-800">Needs Practice</Badge>
  return <Badge variant="destructive">Requires Attention</Badge>
}

function getParentGuidance(accuracy: number) {
  if (accuracy >= 0.9) return {
    icon: <Award className="h-5 w-5 text-green-600" />,
    message: "Excellent work! Your child is demonstrating strong Quranic recitation skills. Continue encouraging regular practice.",
    tips: ["Praise their achievement", "Encourage them to help siblings", "Consider advancing to more challenging passages"],
  }
  if (accuracy >= 0.7) return {
    icon: <Star className="h-5 w-5 text-blue-600" />,
    message: "Good progress! Your child is developing well. A bit more practice will help improve accuracy.",
    tips: ["Practice together during family time", "Listen to Quranic recitations", "Review specific areas that need improvement"],
  }
  if (accuracy >= 0.5) return {
    icon: <Target className="h-5 w-5 text-yellow-600" />,
    message: "Your child is learning but needs more practice. Consider additional support and encouragement.",
    tips: ["Set up daily practice time", "Use Quran apps with audio", "Consider finding a Quran tutor", "Practice specific verses together"],
  }
  return {
    icon: <TrendingUp className="h-5 w-5 text-red-600" />,
    message: "Your child needs significant support. Please work closely with their teacher and consider extra practice time.",
    tips: ["Meet with the teacher", "Daily guided practice sessions", "Start with shorter verses", "Use repetition and audio aids", "Consider one-on-one tutoring"],
  }
}

export default function RecitationFeedbackClient({
  recitation,
  assignment,
  feedback,
  student,
}: {
  recitation: { id: string; submitted_at: string; audio_url: string | null; verse_feedback: any }
  assignment: any
  feedback: { id: string; accuracy: number; notes: string | null } | null
  student: { id: string; first_name: string | null; last_name: string | null; email: string | null }
}) {
  const [showDetails, setShowDetails] = useState(false)

  let verseFeedback = recitation.verse_feedback
  if (typeof verseFeedback === "string") {
    try { verseFeedback = JSON.parse(verseFeedback) } catch {}
  }

  const guidance = feedback ? getParentGuidance(feedback.accuracy) : null

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link href="/parent-dashboard">
                <Button variant="ghost" className="mr-4">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">
                {student.first_name}&apos;s Recitation Results
              </h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Overview Card */}
          <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <BarChart2 className="h-6 w-6 text-purple-600" />
                Performance Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold mb-2 text-purple-600">
                    {feedback ? Math.round(feedback.accuracy * 100) : 0}%
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Accuracy Score</div>
                  {feedback && getAccuracyBadge(feedback.accuracy)}
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold mb-2 text-gray-800">
                    {assignment?.surah_name?.replace(/^\d+\.\s+/, "").split(" (")[0] || assignment?.surah}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    Ayahs {assignment?.start_ayah}-{assignment?.end_ayah}
                  </div>
                  <Badge variant="outline">{assignment?.classes?.name || "Class"}</Badge>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold mb-2 text-gray-800">
                    {formatDatePST(recitation.submitted_at)}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Submitted</div>
                  <Badge variant="secondary">
                    {new Date(recitation.submitted_at) <= new Date(assignment?.due_date) ? "On Time" : "Late"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Parent Guidance */}
          {guidance && (
            <Card className="border-l-4 border-l-purple-500">
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-2">
                  {guidance.icon}
                  Guidance for Parents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 mb-4">{guidance.message}</p>
                <h4 className="font-semibold mb-2">Suggested actions:</h4>
                <ul className="list-disc list-inside space-y-1">
                  {guidance.tips.map((tip, i) => (
                    <li key={i} className="text-gray-600">{tip}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Assignment Details */}
          <Card>
            <CardHeader><CardTitle className="text-xl">Assignment Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <BookOpen className="h-5 w-5 text-purple-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {assignment?.title || generateAssignmentTitle(assignment?.surah_name, assignment?.start_ayah, assignment?.end_ayah)}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {assignment?.surah_name?.replace(/^\d+\.\s+/, "").split(" (")[0] || assignment?.surah}
                      {assignment?.start_ayah && assignment?.end_ayah && (
                        <>, Ayahs {assignment.start_ayah}-{assignment.end_ayah}</>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-purple-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-gray-900">Due Date</h3>
                    <p className="text-sm text-gray-600 mt-1">{formatDatePST(assignment?.due_date)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-purple-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-gray-900">Submitted</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {formatDatePST(recitation.submitted_at, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audio */}
          <Card>
            <CardHeader><CardTitle className="text-xl">Listen to Recitation</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center">
                <div className="bg-purple-100 p-3 rounded-full mr-4">
                  <Headphones className="h-6 w-6 text-purple-600" />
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
          {feedback && (
            <Card>
              <CardHeader><CardTitle className="text-xl">Teacher Feedback</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                      <BarChart2 className="h-5 w-5 mr-2 text-purple-600" />
                      Accuracy Score
                    </h3>
                    <div className="flex items-center mb-2">
                      <div className="flex-1 mr-4">
                        <Progress value={feedback.accuracy * 100} className="h-4" />
                      </div>
                      <div className={`text-2xl font-bold ${getAccuracyColor(feedback.accuracy)}`}>
                        {Math.round(feedback.accuracy * 100)}%
                      </div>
                    </div>
                  </div>
                  {feedback.notes && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2 flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-purple-600" />
                        Teacher&apos;s Comments
                      </h3>
                      <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-400">
                        <p className="text-gray-800">{feedback.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Verse Analysis — toggle is the only interactive part */}
          {verseFeedback && Array.isArray(verseFeedback) && (
            <Card>
              <CardHeader className="cursor-pointer" onClick={() => setShowDetails(!showDetails)}>
                <CardTitle className="text-xl flex items-center justify-between">
                  <span>Detailed Verse Analysis</span>
                  {showDetails ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </CardTitle>
                <p className="text-sm text-gray-600">Click to {showDetails ? "hide" : "show"} verse-by-verse breakdown</p>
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
                        {verse.isMissing ? (
                          <div className="bg-red-100 border border-red-200 rounded p-3">
                            <p className="text-red-700 text-sm">Your child did not recite this verse or it could not be detected.</p>
                            <p className="bg-white p-2 rounded text-right mt-2 border" dir="rtl">{verse.expectedText}</p>
                          </div>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <h5 className="font-medium text-gray-700 mb-1">Expected:</h5>
                                <p className="bg-green-50 p-2 rounded text-right" dir="rtl">{verse.expectedText}</p>
                              </div>
                              <div>
                                <h5 className="font-medium text-gray-700 mb-1">What your child recited:</h5>
                                <p className="bg-blue-50 p-2 rounded text-right" dir="rtl">{verse.transcribedText}</p>
                              </div>
                            </div>
                            {verse.differences?.length > 0 && (
                              <div className="mt-3 bg-yellow-50 p-2 rounded">
                                <h5 className="font-medium text-gray-700 mb-1">Areas to practice:</h5>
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

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/parent-dashboard">
              <Button variant="outline" className="order-2 sm:order-1">Back to Dashboard</Button>
            </Link>
            <Button onClick={() => window.print()} variant="secondary" className="order-1 sm:order-2">
              Print Report
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
