import type { CurrentUserType } from '@/lib/currentUserType'

type UserKind = CurrentUserType['kind'] | null | undefined

/**
 * Who sees real candidate cards/profiles on the public site (names, photos, detail pages).
 * Everyone else gets the gated (blurred) view that pushes to employer registration.
 * Moderators and admins need to review candidates, so they are never gated.
 */
export function canViewFullCandidates(kind: UserKind): boolean {
  return kind === 'employer' || kind === 'moderator' || kind === 'admin'
}

/** Only employers can add candidates to an interview request. */
export function canRequestCandidateInterview(kind: UserKind): boolean {
  return kind === 'employer'
}
