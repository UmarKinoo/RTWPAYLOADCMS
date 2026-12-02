'use server'

import type { Interview } from '@/payload-types'

export interface AcceptInterviewResponse {
  success: boolean
  error?: string
  interview?: Interview
}

export interface RejectInterviewResponse {
  success: boolean
  error?: string
}

const DISABLED_MSG =
  'Interview confirmation is handled by Ready to Work moderators. You can view details in your dashboard.'

/**
 * Candidate accept is disabled — moderators confirm interviews on approve.
 */
export async function acceptInterview(
  _interviewId: number,
): Promise<AcceptInterviewResponse> {
  return { success: false, error: DISABLED_MSG }
}

/**
 * Candidate reject is disabled — moderators confirm or reject interviews.
 */
export async function rejectInterview(
  _interviewId: number,
  _reason?: string,
): Promise<RejectInterviewResponse> {
  return { success: false, error: DISABLED_MSG }
}
