'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getRequestAuthUser } from '@/lib/payload-auth'
import { revalidatePath, revalidateTag } from 'next/cache'
import type { Interview } from '@/payload-types'
import { sendEmail } from '@/lib/email'
import { interviewInvitationEmailTemplate } from '@/lib/email-templates'
import { canRequestInterview } from '@/lib/plan-access'
import { appendInterviewOutcome } from '@/lib/admin/interview-outcome'

export interface ApproveInterviewRequestData {
  scheduledAt?: string
  duration?: number
  meetingLink?: string
  notes?: string
}

export interface ApproveInterviewRequestResponse {
  success: boolean
  error?: string
  interview?: Interview
}

export interface RejectInterviewRequestResponse {
  success: boolean
  error?: string
}

/**
 * Approve an interview request
 * This should be called by a moderator/admin
 */
function canModerateInterviews(user: unknown): boolean {
  const u = user as { collection?: string; role?: string }
  return u?.collection === 'users' && (u?.role === 'admin' || u?.role === 'moderator')
}

export async function approveInterviewRequest(
  interviewId: number,
  data?: ApproveInterviewRequestData,
): Promise<ApproveInterviewRequestResponse> {
  try {
    const payload = await getPayload({ config })
    const user = await getRequestAuthUser(payload)

    if (!user) {
      return { success: false, error: 'Authentication required.' }
    }
    if (!canModerateInterviews(user)) {
      return { success: false, error: 'Only moderators or admins can approve interview requests.' }
    }

    // Get the interview request
    const interview = await payload.findByID({
      collection: 'interviews',
      id: interviewId,
      depth: 1,
    })

    if (!interview) {
      return { success: false, error: 'Interview request not found.' }
    }

    if (interview.status !== 'pending') {
      return {
        success: false,
        error: 'Interview request is not pending approval.',
      }
    }

    // Get employer to check credits / unlimited access
    const employerId =
      typeof interview.employer === 'object' ? interview.employer.id : interview.employer
    const employer = await payload.findByID({
      collection: 'employers',
      id: employerId,
      depth: 1,
    })

    // New requests deduct the credit at send time (creditDeducted=true).
    // Unlimited plans never deduct (creditDeducted=false) — do not charge on approval.
    // Legacy pending requests (created before send-time deduction) are still charged here.
    const access = canRequestInterview(employer)
    const chargeOnApproval = !interview.creditDeducted && !access.unlimited
    if (chargeOnApproval && (employer.wallet?.interviewCredits || 0) <= 0) {
      return { success: false, error: 'Employer has insufficient interview credits.' }
    }

    const now = new Date().toISOString()

    // Moderator approve = final confirmation (candidates no longer Accept/Reject)
    let outcomeHistory = appendInterviewOutcome(interview as Interview, {
      at: now,
      actor: 'moderator',
      action: 'approved',
      note: `Approved by user #${user.id}`,
    })
    outcomeHistory = appendInterviewOutcome(
      { outcomeHistory } as Pick<Interview, 'outcomeHistory'>,
      {
        at: now,
        actor: 'moderator',
        action: 'accepted',
        note: 'Confirmed by moderator (candidate response disabled)',
      },
    )

    // Update interview status and details
    const updateData: any = {
      status: 'scheduled',
      approvedAt: now,
      approvedBy: user.id,
      candidateAcceptedAt: now,
      outcomeHistory,
    }

    if (data?.scheduledAt) {
      updateData.scheduledAt = data.scheduledAt
    }
    if (data?.duration) {
      updateData.duration = data.duration
    }
    if (data?.meetingLink) {
      updateData.meetingLink = data.meetingLink
    }
    if (data?.notes) {
      updateData.notes = data.notes
    }

    const updatedInterview = await payload.update({
      collection: 'interviews',
      id: interviewId,
      data: updateData,
    }) as Interview

    // Deduct interview credit (legacy requests only — new ones already paid at send time)
    if (chargeOnApproval) {
      await payload.update({
        collection: 'interviews',
        id: interviewId,
        data: { creditDeducted: true },
      })
      await payload.update({
        collection: 'employers',
        id: employerId,
        data: {
          wallet: {
            interviewCredits: Math.max(0, (employer.wallet?.interviewCredits || 0) - 1),
            contactUnlockCredits: employer.wallet?.contactUnlockCredits || 0,
          },
        },
      })
    }

    // Get candidate info
    const candidateId =
      typeof interview.candidate === 'object' ? interview.candidate.id : interview.candidate
    const candidate = await payload.findByID({
      collection: 'candidates',
      id: candidateId,
      depth: 0,
    })

    // Candidate notification — confirmed interview (view-only; no accept/reject)
    await payload.create({
      collection: 'notifications',
      data: {
        candidate: candidateId,
        type: 'interview_request_approved',
        title: `Interview confirmed with ${employer.companyName || employer.email || 'Employer'}`,
        message: `Your interview with ${employer.companyName || employer.email} has been confirmed. Open your dashboard for the date, time, and details.`,
        read: false,
        actionUrl: `/dashboard/interviews`,
      },
    })

    // Send email to candidate (in addition to in-app notification)
    const candidateEmail = 'email' in candidate ? (candidate as { email: string }).email : undefined
    if (candidateEmail) {
      const employerName = 'companyName' in employer ? (employer as { companyName?: string }).companyName : undefined
      const html = interviewInvitationEmailTemplate({
        candidateFirstName: candidate.firstName,
        employerName: employerName || (employer as { email: string }).email,
        scheduledAt: String(updatedInterview.scheduledAt),
        jobPosition: updatedInterview.jobPosition ?? undefined,
        jobLocation: updatedInterview.jobLocation ?? undefined,
        salary: updatedInterview.salary ?? undefined,
        accommodationIncluded: updatedInterview.accommodationIncluded ?? undefined,
        transportation: updatedInterview.transportation ?? undefined,
      })
      const emailResult = await sendEmail({
        to: candidateEmail,
        subject: 'Interview Confirmed – Ready to Work',
        html,
      })
      if (!emailResult.success) {
        console.error('[approveInterviewRequest] Failed to send interview confirmation email to candidate:', emailResult.error)
      }
    }

    // Employer notification
    await payload.create({
      collection: 'notifications',
      data: {
        employer: employerId,
        type: 'interview_scheduled',
        title: 'Interview Confirmed',
        message: `Your interview with ${candidate.firstName} ${candidate.lastName} has been confirmed.`,
        read: false,
        actionUrl: `/employer/dashboard?view=interviews&interviewId=${interviewId}`,
      },
    })

    // Revalidate cache
    revalidatePath('/employer/dashboard', 'page')
    revalidatePath('/candidate/dashboard', 'page')
    revalidatePath('/moderator/interviews', 'page')
    revalidateTag(`employer:${employerId}`, 'max')
    revalidateTag(`candidate:${candidateId}`, 'max')
    revalidateTag(`interview:${interviewId}`, 'max')
    revalidateTag('interviews', 'max')

    return { success: true, interview: updatedInterview }
  } catch (error: any) {
    console.error('Error approving interview request:', error)
    return { success: false, error: error.message || 'Failed to approve interview request.' }
  }
}

/**
 * Reject an interview request
 * This should be called by a moderator/admin
 */
export async function rejectInterviewRequest(
  interviewId: number,
  reason?: string,
): Promise<RejectInterviewRequestResponse> {
  try {
    const payload = await getPayload({ config })
    const user = await getRequestAuthUser(payload)

    if (!user) {
      return { success: false, error: 'Authentication required.' }
    }
    if (!canModerateInterviews(user)) {
      return { success: false, error: 'Only moderators or admins can reject interview requests.' }
    }

    // Get the interview request
    const interview = await payload.findByID({
      collection: 'interviews',
      id: interviewId,
      depth: 1,
    })

    if (!interview) {
      return { success: false, error: 'Interview request not found.' }
    }

    if (interview.status !== 'pending') {
      return {
        success: false,
        error: 'Interview request is not pending approval.',
      }
    }

    const now = new Date().toISOString()
    const rejectionReason = reason || 'Interview request rejected by moderator.'

    // Update interview status + who rejected
    await payload.update({
      collection: 'interviews',
      id: interviewId,
      data: {
        status: 'rejected',
        rejectionReason,
        rejectedBy: 'moderator',
        rejectedAt: now,
        creditDeducted: false,
        outcomeHistory: appendInterviewOutcome(interview as Interview, {
          at: now,
          actor: 'moderator',
          action: 'rejected',
          reason: rejectionReason,
          note: `Rejected by user #${user.id}`,
        }),
      },
    })

    // Get candidate and employer info
    const candidateId =
      typeof interview.candidate === 'object' ? interview.candidate.id : interview.candidate
    const employerId =
      typeof interview.employer === 'object' ? interview.employer.id : interview.employer

    // Refund the interview credit that was deducted when the request was sent
    if (interview.creditDeducted) {
      const employer = await payload.findByID({
        collection: 'employers',
        id: employerId,
        depth: 0,
      })
      await payload.update({
        collection: 'employers',
        id: employerId,
        data: {
          wallet: {
            interviewCredits: (employer.wallet?.interviewCredits || 0) + 1,
            contactUnlockCredits: employer.wallet?.contactUnlockCredits || 0,
          },
        },
      })
    }

    const candidate = await payload.findByID({
      collection: 'candidates',
      id: candidateId,
      depth: 0,
    })

    // Create notifications — employer only (candidate was never notified about pending request)
    await payload.create({
      collection: 'notifications',
      data: {
        employer: employerId,
        type: 'system',
        title: 'Interview Request Rejected',
        message: [
          reason
            ? `Your interview request with ${candidate.firstName} ${candidate.lastName} has been rejected. Reason: ${reason}`
            : `Your interview request with ${candidate.firstName} ${candidate.lastName} has been rejected.`,
          interview.creditDeducted ? 'Your interview credit has been refunded.' : '',
        ]
          .filter(Boolean)
          .join(' '),
        read: false,
      },
    })

    // Revalidate cache
    revalidatePath('/employer/dashboard', 'page')
    revalidatePath('/candidate/dashboard', 'page')
    revalidatePath('/moderator/interviews', 'page')
    revalidateTag(`employer:${employerId}`, 'max')
    revalidateTag(`candidate:${candidateId}`, 'max')
    revalidateTag(`interview:${interviewId}`, 'max')
    revalidateTag('interviews', 'max')

    return { success: true }
  } catch (error: any) {
    console.error('Error rejecting interview request:', error)
    return { success: false, error: error.message || 'Failed to reject interview request.' }
  }
}

