"use client"

import { useState, useEffect, useRef } from "react"
import { createClientComponentClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon, XCircleIcon, ClockIcon, PlayIcon, PauseIcon, AlertTriangleIcon, BookOpenIcon } from "lucide-react"
import { formatDateTimePST } from "@/lib/date-utils"
import { getSubmissionsForAssignment } from "@/lib/data/assignments.client"
import type { StudentSubmission, SubmissionRow } from "@/lib/data/assignments.client"

function getAverageVerseAccuracy(verseFeedback: any[] | undefined, fallback: number | undefined) {
  if (Array.isArray(verseFeedback) && verseFeedback.length > 0) {
    const avg = verseFeedback.reduce((sum, v) => sum + (typeof v.accuracy === 'number' ? v.accuracy : 0), 0) / verseFeedback.length;
    return Math.round(avg * 10000) / 100;
  }
  return typeof fallback === 'number' ? Math.round(fallback * 10000) / 100 : 0;
}

export default function SubmissionsList({
  assignmentId,
  dueDate,
}: {
  assignmentId: string
  dueDate: string
}) {
  const [studentSubmissions, setStudentSubmissions] = useState<StudentSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null)
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map())

  const loadSubmissions = async () => {
    try {
      const supabase = createClientComponentClient()
      const data = await getSubmissionsForAssignment(supabase, assignmentId)
      setStudentSubmissions(data)
    } catch (err: any) {
      console.error("Error loading submissions:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (assignmentId) {
      // Initial data load
      loadSubmissions()

      // Set up real-time subscription
      const supabase = createClientComponentClient()
      const channel = supabase
        .channel(`submissions-for-assignment-${assignmentId}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'recitations', filter: `assignment_id=eq.${assignmentId}` },
          (payload) => {
            console.log('Real-time update received!', payload)
            // When an update is received, reload all submission data
            loadSubmissions()
          }
        )
        .subscribe()

      // Cleanup subscription on component unmount
      return () => {
        supabase.removeChannel(channel)
      }
    }
  }, [assignmentId]);

  const handlePlayToggle = (submissionId: string, url: string) => {
    const currentAudio = audioRefs.current.get(submissionId);
    
    if (playingAudioId === submissionId && currentAudio) {
      currentAudio.pause();
      setPlayingAudioId(null);
    } else {
      if (playingAudioId) {
        const previousAudio = audioRefs.current.get(playingAudioId);
        previousAudio?.pause();
      }

      if (currentAudio) {
        currentAudio.currentTime = 0;
        currentAudio.play();
        setPlayingAudioId(submissionId);
      } else {
        const newAudio = new Audio(url);
        audioRefs.current.set(submissionId, newAudio);
        newAudio.play();
        setPlayingAudioId(submissionId);
        newAudio.onended = () => setPlayingAudioId(null);
      }
    }
  };

  if (loading) {
     return (
        <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
        </div>
     )
  }

  if (error) {
    return <div className="bg-destructive/10 text-destructive border border-destructive/20 p-4 rounded-md">Error: {error}</div>
  }

  const isOverallDuePast = new Date(dueDate) < new Date()

  return (
    <div className="space-y-6">
      {studentSubmissions.map((student: StudentSubmission) => (
        <div key={student.student_id} className="border border-border rounded-lg overflow-hidden shadow-sm">
          <div className="p-4 bg-card flex justify-between items-center">
            <div>
                <h4 className="font-medium text-foreground">{student.student_name}</h4>
                <p className="text-xs text-muted-foreground">{student.student_email}</p>
            </div>
            <div className={`flex items-center text-xs font-medium px-2 py-1 rounded-full ${
                              student.has_submitted ? 'bg-success/20 text-success' :
              isOverallDuePast ? 'bg-destructive/20 text-destructive' :
              'bg-warning/20 text-warning'
            }`}>
                {student.has_submitted ? <CheckCircleIcon className="h-3 w-3 mr-1"/> : isOverallDuePast ? <XCircleIcon className="h-3 w-3 mr-1"/> : <ClockIcon className="h-3 w-3 mr-1"/>}
                {student.has_submitted ? 'Submitted' : isOverallDuePast ? 'Overdue' : 'Pending'}
            </div>
          </div>
          
          {student.has_submitted && student.latest_submission && (
            <div className="p-4 space-y-4">
              <div className="flex items-center bg-muted p-3 rounded-md">
                  <Button variant="ghost" size="icon" onClick={() => handlePlayToggle(student.latest_submission!.id, student.latest_submission!.audio_url)} className="mr-3">
                      {playingAudioId === student.latest_submission!.id ? <PauseIcon className="h-4 w-4"/> : <PlayIcon className="h-4 w-4"/>}
                  </Button>
                  <div className="text-sm">
                      <p className="font-medium text-foreground">Latest Recitation</p>
                      <p className="text-xs text-muted-foreground">Submitted: {formatDateTimePST(student.latest_submission.submitted_at)}</p>
                  </div>
              </div>

              <div className="border-t border-border pt-4">
                 <h5 className="text-sm font-medium text-foreground mb-2 flex items-center">AI Feedback</h5>
                 
                 {student.latest_submission.transcription_status === 'completed' && (
                    <div className="space-y-4">
                        {student.latest_submission.feedback && typeof student.latest_submission.feedback.accuracy === 'number' && (
                          <div className="bg-muted p-3 rounded-md">
                            <h6 className="text-xs font-semibold text-muted-foreground mb-1">ACCURACY SCORE</h6>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-muted rounded-full h-2.5">
                                <div
                                  className="bg-success h-2.5 rounded-full"
                                  style={{ width: `${getAverageVerseAccuracy(student.latest_submission.verse_feedback ?? undefined, student.latest_submission.feedback.accuracy)}%` }}
                                ></div>
                              </div>
                              <span className="font-semibold text-lg">{getAverageVerseAccuracy(student.latest_submission.verse_feedback ?? undefined, student.latest_submission.feedback.accuracy)}%</span>
                            </div>
                          </div>
                        )}

                        {student.latest_submission.transcription && (
                          <div className="bg-muted p-3 rounded-md">
                            <h6 className="text-xs font-semibold text-muted-foreground mb-1">TRANSCRIPTION</h6>
                            <p className="text-right font-arabic text-lg" dir="rtl">
                              {student.latest_submission.transcription}
                            </p>
                          </div>
                        )}

                        {student.latest_submission.verse_feedback && student.latest_submission.verse_feedback.length > 0 && (
                          <div className="bg-card border border-border rounded-md p-4">
                            <h6 className="text-xs font-semibold text-muted-foreground mb-3 flex items-center">
                              <BookOpenIcon className="h-3 w-3 mr-1" />
                              VERSE-BY-VERSE ANALYSIS
                            </h6>
                            <div className="space-y-4">
                              {student.latest_submission.verse_feedback.map((verse, index) => (
                                <div key={index} className="border-l-4 border-purple-200 pl-4">
                                                                     <div className="flex items-center justify-between mb-2">
                                     <span className="text-sm font-medium text-foreground">
                                       Ayah {verse.ayah}
                                     </span>
                                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                                    verse.accuracy >= 0.95 ? 'bg-success/20 text-success' :
                              verse.accuracy >= 0.85 ? 'bg-info/20 text-info' :
                              verse.accuracy >= 0.70 ? 'bg-warning/20 text-warning' :
                              'bg-destructive/20 text-destructive'
                                    }`}>
                                      {verse.feedback} ({Math.round(verse.accuracy * 100)}%)
                                    </div>
                                  </div>
                                  
                                  <div className="space-y-2">
                                                                  <div className="bg-success/10 p-2 rounded">
                                <p className="text-xs text-success font-medium mb-1">Expected:</p>
                                      <p className="text-right font-arabic text-sm" dir="rtl">{verse.expectedText}</p>
                                    </div>
                                    
                                                                  <div className="bg-info/10 p-2 rounded">
                                <p className="text-xs text-info font-medium mb-1">Student&apos;s Recitation:</p>
                                      <p className="text-right font-arabic text-sm" dir="rtl">{verse.transcribedText || "No transcription"}</p>
                                    </div>

                                    {verse.differences && verse.differences.length > 0 && (
                                      <div className="bg-orange-50 p-2 rounded">
                                        <p className="text-xs text-orange-600 font-medium mb-1">
                                          Differences Found ({verse.differences.length}):
                                        </p>
                                        <div className="space-y-1">
                                          {verse.differences.slice(0, 3).map((diff, diffIndex) => (
                                            <p key={diffIndex} className="text-xs text-orange-700">
                                              Word {diff.position}: Expected &quot;{diff.expected}&quot; → Heard &quot;{diff.transcribed}&quot;
                                            </p>
                                          ))}
                                          {verse.differences.length > 3 && (
                                            <p className="text-xs text-orange-600 italic">
                                              +{verse.differences.length - 3} more differences
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                 )}

                 {student.latest_submission.transcription_status === 'pending' && (
                    <div className="space-y-4">
                        <div className="bg-muted p-3 rounded-md animate-pulse">
                            <Skeleton className="h-4 w-1/4 mb-2" />
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-2.5 w-full rounded-full" />
                                <Skeleton className="h-4 w-10" />
                            </div>
                        </div>
                        <div className="bg-muted p-3 rounded-md animate-pulse">
                            <Skeleton className="h-4 w-1/3 mb-2" />
                            <Skeleton className="h-6 w-full" />
                            <Skeleton className="h-6 w-3/4 mt-1" />
                        </div>
                    </div>
                 )}
                 {student.latest_submission.transcription_status === 'error' && (
                    <div className="bg-destructive/10 text-destructive border border-destructive/20 p-3 rounded-md">
                        <div className="flex items-start gap-2">
                            <AlertTriangleIcon className="h-5 w-5 flex-shrink-0 mt-0.5" />
                            <div>
                                <h6 className="font-semibold">Processing Failed</h6>
                                <p className="text-xs mt-1">{student.latest_submission.transcription_error || 'An unknown error occurred.'}</p>
                            </div>
                        </div>
                    </div>
                 )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}