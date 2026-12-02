'use client'

import React, { useState } from 'react'
import { Link } from '@/i18n/routing'
import { format } from 'date-fns'
import { Calendar, Clock, MapPin, Briefcase, DollarSign, Home, Car, ArrowLeft, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Candidate } from '@/payload-types'
import type { InterviewListItem } from '@/lib/payload/interviews'
import { cn } from '@/lib/utils'

interface CandidateInterviewsPageProps {
  candidate: Candidate
  interviews: InterviewListItem[]
  /** Use inside dashboard shell (sidebar + header); omit full-page chrome */
  embedded?: boolean
}

export function CandidateInterviewsPage({
  candidate: _candidate,
  interviews: initialInterviews,
  embedded = false,
}: CandidateInterviewsPageProps) {
  const [interviews] = useState(initialInterviews)

  const getStatusBadge = (interview: InterviewListItem) => {
    if (interview.status === 'scheduled') {
      return (
        <Badge className="bg-green-100 text-xs font-medium text-green-800">Confirmed</Badge>
      )
    }
    const statusConfig: Record<string, { label: string; className: string }> = {
      completed: { label: 'Completed', className: 'bg-green-100 text-green-800' },
      cancelled: { label: 'Cancelled', className: 'bg-gray-100 text-gray-800' },
      rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800' },
      no_show: { label: 'No Show', className: 'bg-orange-100 text-orange-800' },
      pending: { label: 'Pending', className: 'bg-amber-100 text-amber-800' },
    }

    const config =
      statusConfig[interview.status] || {
        label: interview.status,
        className: 'bg-gray-100 text-gray-800',
      }

    return (
      <Badge className={cn('text-xs font-medium', config.className)}>{config.label}</Badge>
    )
  }

  const upcomingInterviews = interviews.filter((i) => i.status === 'scheduled')
  const historyInterviews = interviews.filter((i) => i.status !== 'scheduled')

  const renderInterviewCard = (interview: InterviewListItem) => {
    const interviewDate = new Date(interview.scheduledAt)

    return (
      <Card key={interview.id} className="mb-4">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg font-semibold text-[#282828]">
                {interview.employer.companyName}
              </CardTitle>
              <CardDescription className="mt-1">
                {getStatusBadge(interview)}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-[#515151]">
            <Calendar className="h-4 w-4" />
            <span>{format(interviewDate, 'EEEE, MMMM d, yyyy')}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#515151]">
            <Clock className="h-4 w-4" />
            <span>{format(interviewDate, 'h:mm a')} ({interview.duration} minutes)</span>
          </div>

          {interview.jobPosition && (
            <>
              <div className="flex items-center gap-2 text-sm text-[#515151]">
                <Briefcase className="h-4 w-4" />
                <span>{interview.jobPosition}</span>
              </div>
              {interview.jobLocation && (
                <div className="flex items-center gap-2 text-sm text-[#515151]">
                  <MapPin className="h-4 w-4" />
                  <span>{interview.jobLocation}</span>
                </div>
              )}
              {interview.salary && (
                <div className="flex items-center gap-2 text-sm text-[#515151]">
                  <DollarSign className="h-4 w-4" />
                  <span>{interview.salary}</span>
                </div>
              )}
              {(interview.accommodationIncluded || interview.transportation) && (
                <div className="flex items-center gap-4 text-sm text-[#515151]">
                  {interview.accommodationIncluded && (
                    <div className="flex items-center gap-1">
                      <Home className="h-4 w-4" />
                      <span>Accommodation</span>
                    </div>
                  )}
                  {interview.transportation && (
                    <div className="flex items-center gap-1">
                      <Car className="h-4 w-4" />
                      <span>Transportation</span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {interview.meetingLink && interview.status === 'scheduled' && (
            <div className="pt-2">
              <Link href={interview.meetingLink} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="w-full">
                  <Video className="mr-2 h-4 w-4" />
                  Join Meeting
                </Button>
              </Link>
            </div>
          )}

          {interview.notes && (
            <div className="rounded-lg bg-[#f5f5f5] p-3 text-sm text-[#515151]">
              <p className="font-medium">Notes:</p>
              <p className="mt-1">{interview.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  const tabsSection = (
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="upcoming">
              Upcoming ({upcomingInterviews.length})
            </TabsTrigger>
            <TabsTrigger value="all">All ({interviews.length})</TabsTrigger>
            <TabsTrigger value="other">History ({historyInterviews.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {upcomingInterviews.length > 0 ? (
              upcomingInterviews.map(renderInterviewCard)
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="mb-4 h-12 w-12 text-[#cbcbcb]" />
                  <h3 className="mb-2 text-lg font-semibold text-[#282828]">No upcoming interviews</h3>
                  <p className="text-sm text-[#757575]">
                    Confirmed interviews will appear here.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="all" className="space-y-4">
            {interviews.length > 0 ? (
              interviews.map(renderInterviewCard)
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="mb-4 h-12 w-12 text-[#cbcbcb]" />
                  <h3 className="mb-2 text-lg font-semibold text-[#282828]">No interviews</h3>
                  <p className="text-sm text-[#757575]">
                    You don&apos;t have any interviews yet.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="other" className="space-y-4">
            {historyInterviews.length > 0 ? (
              historyInterviews.map(renderInterviewCard)
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar className="mb-4 h-12 w-12 text-[#cbcbcb]" />
                  <h3 className="mb-2 text-lg font-semibold text-[#282828]">No interview history</h3>
                  <p className="text-sm text-[#757575]">
                    You don&apos;t have any completed, cancelled, or rejected interviews.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
  )

  if (embedded) {
    return (
      <div className="mx-auto mt-6 w-full max-w-3xl rounded-2xl bg-white p-4 shadow-sm sm:p-6">
        {tabsSection}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="h-10 w-10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-[#282828] sm:text-3xl">My Interviews</h1>
            <p className="text-sm text-[#757575]">
              {interviews.length} interview{interviews.length !== 1 ? 's' : ''} total
            </p>
          </div>
        </div>
        {tabsSection}
      </div>
    </div>
  )
}
