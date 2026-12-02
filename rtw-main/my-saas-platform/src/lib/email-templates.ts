/**
 * Branded Email Templates for Ready to Work
 * 
 * All templates use brand colors and styling:
 * - Primary: #4644b8 (purple)
 * - Text: #16252d (dark)
 * - Background: #ffffff (white)
 * - Accent: #ecf2ff (light purple)
 */

import { getServerSideURL } from '@/utilities/getURL'
import { defaultLocale } from '@/i18n/config'

// Logo for emails: PNG so it displays in all clients (Gmail, Outlook, etc. often block SVG).
// Served from app URL so links work in dev and production. See scripts/svg-to-png-email-logo.ts
function getEmailLogoUrl(): string {
  return `${getServerSideURL()}/assets/logo-email.png`
}
const supportEmail = process.env.SUPPORT_EMAIL || 'support@readytowork.sa'

/**
 * Get the base app URL for email links
 * Uses getServerSideURL() to ensure correct production URLs
 * Validates that we're not using localhost in production
 */
function getAppUrl(): string {
  const url = getServerSideURL()
  
  // Warn if using localhost in production (but don't break in development)
  if (process.env.NODE_ENV === 'production' && url.includes('localhost')) {
    console.warn(
      '⚠️ WARNING: Email templates are using localhost URL in production!',
      'Please set APP_URL, NEXT_PUBLIC_SERVER_URL, or NEXT_PUBLIC_APP_URL environment variable.'
    )
  }
  
  return url
}

/**
 * Base email template wrapper with branding
 */
function baseEmailTemplate(content: string, title: string): string {
  const appUrl = getAppUrl()
  const logoUrl = getEmailLogoUrl()

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #16252d;
      background-color: #f5f5f5;
      padding: 20px;
    }
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    .email-header {
      background-color: #f8f9ff;
      padding: 32px 24px;
      text-align: center;
      border-bottom: 1px solid #e5e5e5;
    }
    .logo {
      max-width: 200px;
      height: auto;
      margin-bottom: 16px;
    }
    .email-body {
      padding: 40px 32px;
    }
    .email-title {
      font-size: 24px;
      font-weight: 700;
      color: #16252d;
      margin-bottom: 16px;
      line-height: 1.3;
    }
    .email-content {
      font-size: 16px;
      color: #16252d;
      margin-bottom: 24px;
      line-height: 1.6;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background-color: #4644b8;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 16px;
      margin: 24px 0;
      text-align: center;
      transition: background-color 0.2s;
    }
    .button:hover {
      background-color: #3a3aa0;
    }
    .button-secondary {
      background-color: #ecf2ff;
      color: #4644b8 !important;
    }
    .button-secondary:hover {
      background-color: #dce8ff;
    }
    .link {
      color: #4644b8;
      text-decoration: underline;
      word-break: break-all;
    }
    .divider {
      height: 1px;
      background-color: #e5e5e5;
      margin: 32px 0;
    }
    .footer {
      background-color: #f9f9f9;
      padding: 24px 32px;
      text-align: center;
      font-size: 14px;
      color: #757575;
      border-top: 1px solid #e5e5e5;
    }
    .footer-links {
      margin-top: 16px;
    }
    .footer-links a {
      color: #4644b8;
      text-decoration: none;
      margin: 0 8px;
    }
    .alert {
      background-color: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 16px;
      border-radius: 4px;
      margin: 24px 0;
    }
    .alert-info {
      background-color: #e7f3ff;
      border-left-color: #4644b8;
    }
    .alert-success {
      background-color: #d4edda;
      border-left-color: #28a745;
    }
    @media only screen and (max-width: 600px) {
      .email-body {
        padding: 24px 20px;
      }
      .email-title {
        font-size: 20px;
      }
      .button {
        display: block;
        width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <img src="${logoUrl}" alt="Ready to Work" width="200" height="31" class="logo" style="max-width:200px;height:auto;" />
    </div>
    <div class="email-body">
      ${content}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Ready to Work. All rights reserved.</p>
      <div class="footer-links">
        <a href="${appUrl}/${defaultLocale}/about">About Us</a> |
        <a href="${appUrl}/${defaultLocale}/contact">Contact</a> |
        <a href="${appUrl}/${defaultLocale}/privacy-policy">Privacy Policy</a>
      </div>
      <p style="margin-top: 12px; font-size: 12px;">
        If you have any questions, contact us at <a href="mailto:${supportEmail}" style="color: #4644b8;">${supportEmail}</a>
      </p>
    </div>
  </div>
</body>
</html>
  `
}

/**
 * Email verification template for new registrations
 */
export function verificationEmailTemplate(email: string, token: string, userType: 'candidate' | 'employer' = 'candidate'): string {
  const appUrl = getAppUrl()
  const verificationUrl = `${appUrl}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}&type=${userType}`
  const userTypeLabel = userType === 'employer' ? 'employer' : 'candidate'
  
  const content = `
    <h1 class="email-title">Verify Your Email Address</h1>
    <p class="email-content">
      Welcome to Ready to Work! We're excited to have you join our platform.
    </p>
    <p class="email-content">
      To complete your ${userTypeLabel} account registration, please verify your email address by clicking the button below:
    </p>
    <div style="text-align: center;">
      <a href="${verificationUrl}" class="button">Verify Email Address</a>
    </div>
    <div class="divider"></div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      Or copy and paste this link into your browser:
    </p>
    <p class="email-content" style="font-size: 14px;">
      <a href="${verificationUrl}" class="link">${verificationUrl}</a>
    </p>
    <div class="alert alert-info">
      <strong>⏰ This verification link will expire in 24 hours.</strong>
      <p style="margin-top: 8px; font-size: 14px;">If you didn't create an account, you can safely ignore this email.</p>
    </div>
  `
  
  return baseEmailTemplate(content, 'Verify Your Email - Ready to Work')
}

/**
 * Welcome email template (sent after email verification)
 */
export function welcomeEmailTemplate(email: string, userType: 'candidate' | 'employer' = 'candidate'): string {
  const appUrl = getAppUrl()
  // Use default locale for dashboard URLs to ensure proper routing
  const dashboardUrl =
    userType === 'employer'
      ? `${appUrl}/${defaultLocale}/employer/dashboard`
      : `${appUrl}/${defaultLocale}/dashboard?complete=1`
  const userTypeLabel = userType === 'employer' ? 'employer' : 'candidate'

  const candidateContent = `
    <h1 class="email-title">Welcome to Ready to Work!</h1>
    <p class="email-content">
      Hi there,
    </p>
    <p class="email-content">
      Your email has been verified and your candidate account is ready. Complete the required profile fields so employers can find and hire you faster.
    </p>
    <div class="alert alert-success">
      <strong>Account verified</strong>
      <p style="margin-top: 8px; font-size: 14px;">Next step: finish your hire-ready profile (CV, About me, and contact details).</p>
    </div>
    <div style="text-align: center;">
      <a href="${dashboardUrl}" class="button">Complete your profile</a>
    </div>
    <div class="divider"></div>
    <p class="email-content">
      <strong>What's next?</strong>
    </p>
    <ul style="color: #16252d; line-height: 1.8; margin-left: 20px;">
      <li>Upload your resume / CV</li>
      <li>Write a short About me</li>
      <li>Confirm WhatsApp and availability</li>
    </ul>
    <p class="email-content">
      If you have any questions, our support team is here to help!
    </p>
  `

  const employerContent = `
    <h1 class="email-title">Welcome to Ready to Work!</h1>
    <p class="email-content">
      Hi there,
    </p>
    <p class="email-content">
      Your email has been successfully verified! Your ${userTypeLabel} account is now fully activated and ready to use.
    </p>
    <div class="alert alert-success">
      <strong>Account Verified</strong>
      <p style="margin-top: 8px; font-size: 14px;">You can now access all features of your account.</p>
    </div>
    <div style="text-align: center;">
      <a href="${dashboardUrl}" class="button">Go to Dashboard</a>
    </div>
    <div class="divider"></div>
    <p class="email-content">
      <strong>What's next?</strong>
    </p>
    <ul style="color: #16252d; line-height: 1.8; margin-left: 20px;">
      <li>Browse and search qualified candidates</li>
      <li>Schedule interviews with top talent</li>
      <li>Access candidate contact details</li>
    </ul>
    <p class="email-content">
      If you have any questions, our support team is here to help!
    </p>
  `

  return baseEmailTemplate(
    userType === 'candidate' ? candidateContent : employerContent,
    'Welcome to Ready to Work',
  )
}

/**
 * Password reset email template
 */
export function passwordResetEmailTemplate(email: string, token: string, userType: 'candidate' | 'employer' = 'candidate'): string {
  const appUrl = getAppUrl()
  // Use default locale from config for proper routing (supports en/ar locales)
  const resetUrl = `${appUrl}/${defaultLocale}/reset-password?token=${token}&email=${encodeURIComponent(email)}&type=${userType}`
  
  const content = `
    <h1 class="email-title">Reset Your Password</h1>
    <p class="email-content">
      We received a request to reset your password for your Ready to Work account.
    </p>
    <p class="email-content">
      Click the button below to create a new password:
    </p>
    <div style="text-align: center;">
      <a href="${resetUrl}" class="button">Reset Password</a>
    </div>
    <div class="divider"></div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      Or copy and paste this link into your browser:
    </p>
    <p class="email-content" style="font-size: 14px;">
      <a href="${resetUrl}" class="link">${resetUrl}</a>
    </p>
    <div class="alert">
      <strong>⏰ This link will expire in 1 hour.</strong>
      <p style="margin-top: 8px; font-size: 14px;">
        If you didn't request a password reset, you can safely ignore this email. Your password won't be changed until you create a new one.
      </p>
    </div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      For security reasons, if you didn't make this request, please contact our support team immediately.
    </p>
  `
  
  return baseEmailTemplate(content, 'Reset Your Password - Ready to Work')
}

/**
 * Password changed confirmation email
 */
export function passwordChangedEmailTemplate(): string {
  const appUrl = getAppUrl()
  
  const content = `
    <h1 class="email-title">Password Successfully Changed</h1>
    <p class="email-content">
      This is a confirmation that your password was successfully changed.
    </p>
    <div class="alert alert-success">
      <strong>✅ Password Updated</strong>
      <p style="margin-top: 8px; font-size: 14px;">Your account is now secured with your new password.</p>
    </div>
    <div class="alert">
      <strong>🔒 Security Notice</strong>
      <p style="margin-top: 8px; font-size: 14px;">
        <strong>Didn't make this change?</strong><br/>
        If you didn't change your password, please contact our support team immediately as your account may be compromised.
      </p>
    </div>
    <p class="email-content">
      For security reasons, you may need to sign in again on your devices.
    </p>
    <div style="text-align: center; margin-top: 32px;">
      <a href="${appUrl}/${defaultLocale}/login" class="button button-secondary">Sign In</a>
    </div>
  `
  
  return baseEmailTemplate(content, 'Password Changed - Ready to Work')
}

/**
 * User invitation email for Payload admin/blog-editor – set password on Payload's native reset page.
 * Link: /admin/reset/:token (they have canAccessAdmin so they land in admin after reset).
 */
export function invitationEmailTemplatePayloadReset(email: string, resetToken: string): string {
  const appUrl = getAppUrl()
  const resetUrl = `${appUrl}/admin/reset/${encodeURIComponent(resetToken)}`

  const content = `
    <h1 class="email-title">You're Invited</h1>
    <p class="email-content">
      An administrator has created an account for you on Ready to Work.
    </p>
    <p class="email-content">
      Click the button below to set your password and activate your account:
    </p>
    <div style="text-align: center;">
      <a href="${resetUrl}" class="button">Set Your Password</a>
    </div>
    <div class="divider"></div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      Or copy and paste this link into your browser:
    </p>
    <p class="email-content" style="font-size: 14px;">
      <a href="${resetUrl}" class="link">${resetUrl}</a>
    </p>
    <div class="alert">
      <strong>⏰ This link expires in 1 hour.</strong>
      <p style="margin-top: 8px; font-size: 14px;">
        If you didn't expect this invitation, you can safely ignore this email.
      </p>
    </div>
  `

  return baseEmailTemplate(content, 'Set Your Password - Ready to Work')
}

/**
 * User invitation email for moderator (and user role) – set password on our accept-invitation page.
 * Link: /:locale/accept-invitation?token=...&email=... so they never touch /admin (no canAccessAdmin).
 */
export function invitationEmailTemplateAcceptInvitation(email: string, token: string): string {
  const appUrl = getAppUrl()
  const acceptUrl = `${appUrl}/${defaultLocale}/accept-invitation?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`

  const content = `
    <h1 class="email-title">You're Invited</h1>
    <p class="email-content">
      An administrator has created an account for you on Ready to Work.
    </p>
    <p class="email-content">
      Click the button below to set your password and activate your account:
    </p>
    <div style="text-align: center;">
      <a href="${acceptUrl}" class="button">Set Your Password</a>
    </div>
    <div class="divider"></div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      Or copy and paste this link into your browser:
    </p>
    <p class="email-content" style="font-size: 14px;">
      <a href="${acceptUrl}" class="link">${acceptUrl}</a>
    </p>
    <div class="alert">
      <strong>⏰ This link expires in 7 days.</strong>
      <p style="margin-top: 8px; font-size: 14px;">
        If you didn't expect this invitation, you can safely ignore this email.
      </p>
    </div>
  `

  return baseEmailTemplate(content, 'Set Your Password - Ready to Work')
}

/** @deprecated Use invitationEmailTemplatePayloadReset or invitationEmailTemplateAcceptInvitation by role. */
export function invitationEmailTemplate(email: string, resetToken: string): string {
  return invitationEmailTemplatePayloadReset(email, resetToken)
}

/**
 * Employer-specific welcome email
 */
export function employerWelcomeEmailTemplate(companyName: string, responsiblePerson: string): string {
  const appUrl = getAppUrl()
  
  const content = `
    <h1 class="email-title">Welcome to Ready to Work, ${responsiblePerson}! 🎉</h1>
    <p class="email-content">
      Thank you for registering <strong>${companyName}</strong> on Ready to Work.
    </p>
    <p class="email-content">
      Your employer account is now active and ready to help you find the best talent for your team.
    </p>
    <div class="alert alert-success">
      <strong>✅ Account Ready</strong>
      <p style="margin-top: 8px; font-size: 14px;">Start exploring our pool of qualified candidates today.</p>
    </div>
    <div style="text-align: center;">
      <a href="${appUrl}/${defaultLocale}/employer/dashboard" class="button">Go to Employer Dashboard</a>
    </div>
    <div class="divider"></div>
    <p class="email-content">
      <strong>What you can do:</strong>
    </p>
    <ul style="color: #16252d; line-height: 1.8; margin-left: 20px;">
      <li>Browse thousands of qualified candidates</li>
      <li>Use advanced filters to find the perfect match</li>
      <li>Schedule interviews directly through the platform</li>
      <li>Access candidate contact details after interviews</li>
      <li>Manage your subscription and credits</li>
    </ul>
    <p class="email-content">
      Need help getting started? Check out our <a href="${appUrl}/${defaultLocale}/pricing" class="link">pricing plans</a> or contact our support team.
    </p>
  `
  
  return baseEmailTemplate(content, 'Welcome to Ready to Work')
}

/** Admin sign-up notification: candidate data */
export interface AdminSignUpCandidateData {
  firstName: string
  lastName: string
  email: string
  phone: string
  jobTitle: string
  nationality: string
  location: string
}

/** Admin sign-up notification: employer data */
export interface AdminSignUpEmployerData {
  responsiblePerson: string
  companyName: string
  email: string
  phone?: string | null
}

/**
 * Branded email sent to CONTACT_EMAIL when a candidate or employer signs up.
 * Matches contact form notification style (gradient header, table of fields).
 */
export function adminSignUpNotificationTemplate(
  type: 'candidate' | 'employer',
  data: AdminSignUpCandidateData | AdminSignUpEmployerData,
): string {
  const title = type === 'candidate' ? 'New Candidate Sign-Up' : 'New Employer Sign-Up'
  const subTitle =
    type === 'candidate'
      ? 'A new candidate has registered on Ready to Work.'
      : 'A new employer has registered on Ready to Work.'

  const rows =
    type === 'candidate'
      ? [
          { label: 'Name', value: `${(data as AdminSignUpCandidateData).firstName} ${(data as AdminSignUpCandidateData).lastName}` },
          { label: 'Email', value: (data as AdminSignUpCandidateData).email },
          { label: 'Phone', value: (data as AdminSignUpCandidateData).phone },
          { label: 'Job title', value: (data as AdminSignUpCandidateData).jobTitle },
          { label: 'Nationality', value: (data as AdminSignUpCandidateData).nationality },
          { label: 'Location', value: (data as AdminSignUpCandidateData).location },
        ]
      : [
          { label: 'Responsible person', value: (data as AdminSignUpEmployerData).responsiblePerson },
          { label: 'Company', value: (data as AdminSignUpEmployerData).companyName },
          { label: 'Email', value: (data as AdminSignUpEmployerData).email },
          ...((data as AdminSignUpEmployerData).phone
            ? [{ label: 'Phone', value: (data as AdminSignUpEmployerData).phone! }]
            : []),
        ]

  const tableRows = rows
    .map(
      (r) =>
        `<tr>
          <td style="padding: 8px 0; color: #666; font-weight: bold; width: 140px;">${r.label}:</td>
          <td style="padding: 8px 0; color: #16252d;">${r.value}</td>
        </tr>`,
    )
    .join('')

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
  </head>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #4644b8 0%, #6366f1 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
      <h1 style="color: white; margin: 0; font-size: 28px;">${title}</h1>
      <p style="color: rgba(255,255,255,0.95); margin: 12px 0 0; font-size: 16px;">${subTitle}</p>
    </div>
    <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px;">
      <div style="background: white; padding: 20px; border-radius: 8px;">
        <h2 style="color: #16252d; margin-top: 0; font-size: 20px;">Details</h2>
        <table style="width: 100%; border-collapse: collapse;">
          ${tableRows}
        </table>
      </div>
      <p style="font-size: 14px; color: #757575; margin-top: 20px;">You can view and manage this ${type} in the Payload CMS admin panel.</p>
      <p style="font-size: 12px; color: #999; margin-top: 24px;">Ready to Work · This is an automated notification.</p>
    </div>
  </body>
</html>
  `
}

export interface InterviewInvitationEmailParams {
  candidateFirstName: string
  employerName: string
  scheduledAt: string
  jobPosition?: string
  jobLocation?: string
  salary?: string
  accommodationIncluded?: boolean
  transportation?: boolean
}

/**
 * Interview confirmation email sent to candidate when a moderator approves a request.
 * Candidates no longer accept/decline in-app — this is informational only.
 */
export function interviewInvitationEmailTemplate(params: InterviewInvitationEmailParams): string {
  const appUrl = getAppUrl()
  const interviewsUrl = `${appUrl}/${defaultLocale}/dashboard/interviews`

  const scheduledDate = new Date(params.scheduledAt)
  const formattedDate = scheduledDate.toLocaleDateString('en-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const formattedTime = scheduledDate.toLocaleTimeString('en-SA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  const details: string[] = []
  if (params.jobPosition) details.push(`<strong>Position:</strong> ${params.jobPosition}`)
  if (params.jobLocation) details.push(`<strong>Location:</strong> ${params.jobLocation}`)
  if (params.salary) details.push(`<strong>Salary:</strong> ${params.salary}`)
  if (params.accommodationIncluded !== undefined) {
    details.push(`<strong>Accommodation:</strong> ${params.accommodationIncluded ? 'Included' : 'Not included'}`)
  }
  if (params.transportation !== undefined) {
    details.push(`<strong>Transportation:</strong> ${params.transportation ? 'Provided' : 'Not provided'}`)
  }
  const detailsHtml = details.length > 0
    ? `<div class="alert alert-info" style="margin: 20px 0;"><p style="margin: 0; font-size: 14px;">${details.join(' &middot; ')}</p></div>`
    : ''

  const content = `
    <h1 class="email-title">Interview Confirmed</h1>
    <p class="email-content">
      Hi ${params.candidateFirstName},
    </p>
    <p class="email-content">
      Your interview with <strong>${params.employerName}</strong> has been confirmed via Ready to Work.
    </p>
    <div class="alert alert-success">
      <strong>📅 ${formattedDate}</strong><br/>
      <strong>🕐 ${formattedTime}</strong>
    </div>
    ${detailsHtml}
    <p class="email-content">
      Log in to your dashboard to view full details and any meeting link when available.
    </p>
    <div style="text-align: center;">
      <a href="${interviewsUrl}" class="button">View interview in dashboard</a>
    </div>
    <div class="divider"></div>
    <p class="email-content" style="font-size: 14px; color: #757575;">
      You're also receiving an in-app notification. If you have any questions, contact our support team.
    </p>
  `

  return baseEmailTemplate(content, 'Interview Confirmed - Ready to Work')
}

export interface InterviewModerationReviewEmailParams {
  employerName: string
  candidateName: string
  scheduledAt: string
  jobPosition?: string
  jobLocation?: string
  salary?: string
  queueUrl: string
}

export function interviewModerationReviewEmailTemplate(
  params: InterviewModerationReviewEmailParams,
): string {
  const scheduledDate = new Date(params.scheduledAt)
  const formattedDate = scheduledDate.toLocaleDateString('en-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const formattedTime = scheduledDate.toLocaleTimeString('en-SA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })

  const details: string[] = []
  if (params.jobPosition) details.push(`<strong>Position:</strong> ${params.jobPosition}`)
  if (params.jobLocation) details.push(`<strong>Location:</strong> ${params.jobLocation}`)
  if (params.salary) details.push(`<strong>Salary:</strong> ${params.salary}`)
  const detailsHtml =
    details.length > 0
      ? `<p style="margin: 8px 0 0; color: #515151; font-size: 14px;">${details.join(' · ')}</p>`
      : ''

  const content = `
    <p class="email-content">An employer has requested an interview that needs your approval.</p>
    <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <p style="margin: 0 0 8px;"><strong>${params.employerName}</strong> → <strong>${params.candidateName}</strong></p>
      <p style="margin: 0; color: #515151;">Proposed: ${formattedDate} at ${formattedTime}</p>
      ${detailsHtml}
    </div>
    <div style="text-align: center;">
      <a href="${params.queueUrl}" class="button">Review interview requests</a>
    </div>
  `
  return baseEmailTemplate(content, 'Interview request awaiting approval')
}

export interface CandidateModerationReviewEmailParams {
  candidateName: string
  jobTitle: string
  location: string
  nationality: string
  email?: string
  phone?: string
  reviewUrl: string
  queueUrl: string
}

export function candidateModerationReviewEmailTemplate(
  params: CandidateModerationReviewEmailParams,
): string {
  const contactLines = [
    params.email ? `<p style="margin: 0 0 4px; color: #515151;">Email: ${params.email}</p>` : '',
    params.phone ? `<p style="margin: 0 0 4px; color: #515151;">Phone: ${params.phone}</p>` : '',
  ]
    .filter(Boolean)
    .join('')

  const content = `
    <p class="email-content">
      A candidate has verified their phone and is <strong>ready for profile review</strong> on Ready to Work.
    </p>
    <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0;">
      <p style="margin: 0 0 8px;"><strong>${params.candidateName}</strong></p>
      <p style="margin: 0 0 4px; color: #515151;">${params.jobTitle}</p>
      <p style="margin: 0 0 4px; color: #515151;">${params.location} · ${params.nationality}</p>
      ${contactLines}
    </div>
    <div style="text-align: center; margin: 20px 0;">
      <a href="${params.queueUrl}" class="button">Open moderator queue</a>
    </div>
    <p class="email-content" style="font-size: 14px; color: #757575; margin-top: 12px; text-align: center;">
      Or <a href="${params.reviewUrl}" style="color: #4644b8;">review this profile directly</a>
    </p>
  `
  return baseEmailTemplate(content, 'Candidate profile awaiting review')
}

export interface CandidateModerationReminderEmailParams {
  pendingCount: number
  pendingInterviewCount: number
  oldestHours: number
  queueUrl: string
  interviewsQueueUrl: string
}

export function candidateModerationReminderEmailTemplate(
  params: CandidateModerationReminderEmailParams,
): string {
  const profileLabel = `${params.pendingCount} candidate profile${params.pendingCount === 1 ? '' : 's'}`
  const interviewLabel = `${params.pendingInterviewCount} interview request${params.pendingInterviewCount === 1 ? '' : 's'}`

  const content = `
    <p class="email-content">
      You have <strong>${profileLabel}</strong> and <strong>${interviewLabel}</strong> still waiting for review.
    </p>
    ${
      params.oldestHours >= 24
        ? `<p class="email-content">The oldest profile has been waiting for over <strong>${params.oldestHours} hours</strong>.</p>`
        : ''
    }
    <div style="text-align: center;">
      <a href="${params.queueUrl}" class="button">Review candidate profiles</a>
    </div>
    ${
      params.pendingInterviewCount > 0
        ? `<div style="text-align: center; margin-top: 16px;">
      <a href="${params.interviewsQueueUrl}" class="button" style="background-color: #16252d;">Review interview requests</a>
    </div>`
        : ''
    }
  `
  return baseEmailTemplate(content, 'Reminder: moderation queue')
}

export interface CandidateProfileDecisionEmailParams {
  firstName: string
  dashboardUrl: string
  reason?: string
}

export function candidateProfileApprovedEmailTemplate(
  params: Pick<CandidateProfileDecisionEmailParams, 'firstName' | 'dashboardUrl'>,
): string {
  const content = `
    <p class="email-content">Hi ${params.firstName},</p>
    <p class="email-content">
      Great news — your Ready to Work profile has been <strong>approved</strong> and is now visible to employers on our platform.
    </p>
    <div style="text-align: center;">
      <a href="${params.dashboardUrl}" class="button">Go to your dashboard</a>
    </div>
  `
  return baseEmailTemplate(content, 'Your profile is now live')
}

export function candidateProfileRejectedEmailTemplate(
  params: CandidateProfileDecisionEmailParams,
): string {
  const reasonBlock = params.reason
    ? `<p class="email-content"><strong>Reason:</strong> ${params.reason}</p>`
    : ''
  const content = `
    <p class="email-content">Hi ${params.firstName},</p>
    <p class="email-content">
      We were unable to approve your profile at this time. It will not appear on the public candidates page.
    </p>
    ${reasonBlock}
    <p class="email-content">You can update your profile and we will review it again.</p>
    <div style="text-align: center;">
      <a href="${params.dashboardUrl}" class="button">Update your profile</a>
    </div>
  `
  return baseEmailTemplate(content, 'Profile review update')
}

export function candidateProfileNeedsChangesEmailTemplate(
  params: CandidateProfileDecisionEmailParams,
): string {
  const reasonBlock = params.reason
    ? `<p class="email-content"><strong>What to update:</strong> ${params.reason}</p>`
    : '<p class="email-content">Please review your profile details and make the requested updates.</p>'
  const content = `
    <p class="email-content">Hi ${params.firstName},</p>
    <p class="email-content">
      Your profile is almost ready. We need a few changes before it can go live on Ready to Work.
    </p>
    ${reasonBlock}
    <div style="text-align: center;">
      <a href="${params.dashboardUrl}" class="button">Edit your profile</a>
    </div>
  `
  return baseEmailTemplate(content, 'Action needed on your profile')
}

export interface PaymentSuccessEmailParams {
  companyName: string
  planTitle: string
  price?: string
  interviewCredits: number
  contactUnlockCredits: number
  unlimitedInterviews?: boolean
  validityDays?: number
  dashboardUrl: string
}

export function paymentSuccessEmailTemplate(params: PaymentSuccessEmailParams): string {
  const priceRow = params.price
    ? `<p class="email-content"><strong>Amount paid:</strong> ${params.price}</p>`
    : ''
  const days = params.validityDays || 30
  const interviewPart = params.unlimitedInterviews
    ? `Unlimited interviews for ${days} days`
    : `${params.interviewCredits} interview credit${params.interviewCredits === 1 ? '' : 's'}`
  const cvPart =
    params.contactUnlockCredits > 0
      ? `${params.contactUnlockCredits} CV${params.contactUnlockCredits === 1 ? '' : 's'} shared by our operations team`
      : null
  const content = `
    <p class="email-content">Hi ${params.companyName},</p>
    <p class="email-content">
      Thank you for your purchase — your payment was received and your plan is now active for ${days} days.
    </p>
    <p class="email-content"><strong>Plan:</strong> ${params.planTitle}</p>
    ${priceRow}
    <p class="email-content">
      <strong>Included:</strong> ${interviewPart}${cvPart ? ` and ${cvPart}` : ''}.
    </p>
    <p class="email-content">You can now send interview requests to candidates.</p>
    <div style="text-align: center;">
      <a href="${params.dashboardUrl}" class="button">Go to your dashboard</a>
    </div>
  `
  return baseEmailTemplate(content, 'Payment confirmed — your plan is active')
}

export interface PaymentFailedEmailParams {
  companyName: string
  planTitle: string
  pricingUrl: string
}

export function paymentFailedEmailTemplate(params: PaymentFailedEmailParams): string {
  const content = `
    <p class="email-content">Hi ${params.companyName},</p>
    <p class="email-content">
      Unfortunately your payment for the <strong>${params.planTitle}</strong> plan was not completed,
      so no credits were added to your account.
    </p>
    <p class="email-content">
      You can try again at any time. If you believe you were charged, please contact us at
      <a href="mailto:${supportEmail}">${supportEmail}</a>.
    </p>
    <div style="text-align: center;">
      <a href="${params.pricingUrl}" class="button">Try again</a>
    </div>
  `
  return baseEmailTemplate(content, 'Payment not completed')
}
