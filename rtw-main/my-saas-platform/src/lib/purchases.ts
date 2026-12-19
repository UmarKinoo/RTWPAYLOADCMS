'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getRequestAuthUser } from '@/lib/payload-auth'
import { revalidatePath } from 'next/cache'
import { sendPayment } from '@/lib/myfatoorah'
import { getServerSideURL } from '@/utilities/getURL'
import { buildPlanPurchaseMessage, computePlanExpiresAt } from '@/lib/plan-access'
import { priceBreakdown } from '@/lib/vat'
import { isRetiredPlan } from '@/lib/payload/plans'

export interface MockPurchaseResponse {
  success: boolean
  error?: string
  wallet?: {
    interviewCredits: number
    contactUnlockCredits: number
  }
}

export interface StartPaymentResponse {
  success: boolean
  error?: string
  paymentUrl?: string
}

/**
 * Start MyFatoorah payment: create pending purchase, create invoice, return payment URL.
 * Client should redirect user to paymentUrl.
 */
export async function startPayment(planSlug: string): Promise<StartPaymentResponse> {
  try {
    const payload = await getPayload({ config })
    const user = await getRequestAuthUser(payload)

    if (!user || user.collection !== 'employers') {
      return { success: false, error: 'Not authenticated as an employer.' }
    }

    const plans = await payload.find({
      collection: 'plans',
      where: { slug: { equals: planSlug } },
      limit: 1,
    })
    if (plans.docs.length === 0) return { success: false, error: 'Plan not found' }
    const plan = plans.docs[0]
    if (isRetiredPlan(plan.slug)) {
      return { success: false, error: 'This plan is no longer available.' }
    }
    if (plan.entitlements?.isCustom) {
      return { success: false, error: 'Custom plans require a request form.' }
    }
    if (plan.price == null || plan.price <= 0) {
      return { success: false, error: 'Plan has no price.' }
    }

    const employer = await payload.findByID({
      collection: 'employers',
      id: user.id,
    })
    if (!employer) return { success: false, error: 'Employer profile not found' }

    const purchase = await payload.create({
      collection: 'purchases',
      data: {
        employer: user.id,
        plan: plan.id,
        status: 'pending',
        creditsGranted: {
          interviewCreditsGranted: plan.entitlements?.interviewCreditsGranted || 0,
          contactUnlockCreditsGranted: plan.entitlements?.contactUnlockCreditsGranted || 0,
        },
        source: 'myfatoorah',
      },
    })

    const baseUrl = getServerSideURL().replace(/\/$/, '')
    const customerName =
      (employer as any).companyName || (employer as any).responsiblePerson || employer.email || 'Customer'
    const customerEmail = employer.email || ''

    const exclusive = Number(plan.price)
    if (Number.isNaN(exclusive) || exclusive <= 0) {
      return { success: false, error: 'Invalid plan price.' }
    }
    // Plan price in CMS is VAT-exclusive; charge exclusive + 15% VAT.
    const { exclusive: base, vat, total: invoiceValue } = priceBreakdown(exclusive)
    const planItemName = (plan.title || plan.slug || 'Plan').slice(0, 180)
    const result = await sendPayment({
      CustomerName: customerName,
      CustomerEmail: customerEmail,
      InvoiceValue: invoiceValue,
      DisplayCurrencyIso: plan.currency || 'SAR',
      CallBackUrl: `${baseUrl}/api/payment/callback?success=1`,
      ErrorUrl: `${baseUrl}/api/payment/callback?success=0`,
      Language: 'en',
      CustomerReference: String(purchase.id),
      UserDefinedField: String(purchase.id),
      InvoiceItems: [
        {
          ItemName: planItemName,
          Quantity: 1,
          UnitPrice: base,
        },
        {
          ItemName: 'VAT 15%',
          Quantity: 1,
          UnitPrice: vat,
        },
      ],
    })

    if (!result.IsSuccess || !result.Data?.InvoiceURL) {
      await payload.update({
        collection: 'purchases',
        id: purchase.id,
        data: { status: 'failed' },
      })
      return {
        success: false,
        error: result.Message || 'Failed to create payment.',
      }
    }

    await payload.update({
      collection: 'purchases',
      id: purchase.id,
      data: { paymentGatewayId: String(result.Data.InvoiceId) },
    })

    return {
      success: true,
      paymentUrl: result.Data.InvoiceURL,
    }
  } catch (error: any) {
    console.error('Error starting payment:', error)
    return {
      success: false,
      error: error?.message || 'Failed to start payment.',
    }
  }
}

/**
 * Mock purchase endpoint - creates a purchase and grants credits to employer
 * @param planSlug - The slug of the plan to purchase
 */
export async function mockPurchase(planSlug: string): Promise<MockPurchaseResponse> {
  try {
    // Mock checkout grants credits without payment — never allow it in production
    // unless explicitly enabled for testing via ALLOW_MOCK_CHECKOUT=true
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MOCK_CHECKOUT !== 'true') {
      return {
        success: false,
        error: 'Online payment is not available right now. Please try again later or contact support.',
      }
    }

    const payload = await getPayload({ config })
    const user = await getRequestAuthUser(payload)

    if (!user) {
      return {
        success: false,
        error: 'Not authenticated. Please log in as an employer.',
      }
    }

    // Verify user is from employers collection
    if (user.collection !== 'employers') {
      return {
        success: false,
        error: 'Only employers can make purchases.',
      }
    }

    // Find plan by slug
    const plans = await payload.find({
      collection: 'plans',
      where: {
        slug: {
          equals: planSlug,
        },
      },
      limit: 1,
    })

    if (plans.docs.length === 0) {
      return {
        success: false,
        error: 'Plan not found',
      }
    }

    const plan = plans.docs[0]

    if (isRetiredPlan(plan.slug)) {
      return { success: false, error: 'This plan is no longer available.' }
    }

    // Don't process custom plans - they should route to request form
    if (plan.entitlements?.isCustom) {
      return {
        success: false,
        error: 'Custom plans require a request form. Please contact support.',
      }
    }

    // Get current employer with wallet
    const employer = await payload.findByID({
      collection: 'employers',
      id: user.id,
    })

    if (!employer) {
      return {
        success: false,
        error: 'Employer profile not found',
      }
    }

    // Create purchase record
    const purchase = await payload.create({
      collection: 'purchases',
      data: {
        employer: user.id,
        plan: plan.id,
        status: 'active',
        creditsGranted: {
          interviewCreditsGranted: plan.entitlements?.interviewCreditsGranted || 0,
          contactUnlockCreditsGranted: plan.entitlements?.contactUnlockCreditsGranted || 0,
        },
        source: 'mock_checkout',
      },
    })

    // Update employer wallet
    const currentInterviewCredits = employer.wallet?.interviewCredits || 0
    const currentContactUnlockCredits = employer.wallet?.contactUnlockCredits || 0

    const newInterviewCredits =
      currentInterviewCredits + (plan.entitlements?.interviewCreditsGranted || 0)
    const newContactUnlockCredits =
      currentContactUnlockCredits + (plan.entitlements?.contactUnlockCreditsGranted || 0)

    const planExpiresAt = computePlanExpiresAt(plan.entitlements?.validityDays)

    // Update employer with new credits and features
    await payload.update({
      collection: 'employers',
      id: user.id,
      data: {
        wallet: {
          interviewCredits: newInterviewCredits,
          contactUnlockCredits: newContactUnlockCredits,
        },
        activePlan: plan.id,
        planExpiresAt,
        features: {
          basicFilters: plan.entitlements?.basicFilters || false,
          nationalityRestriction: 'NONE',
        },
      },
    })

    try {
      await payload.create({
        collection: 'notifications',
        data: {
          employer: user.id,
          type: 'system',
          title: 'Payment successful',
          message: buildPlanPurchaseMessage(plan),
          read: false,
          actionUrl: '/employer/dashboard',
        },
      })
    } catch (notifyError) {
      console.error('Failed to create mock purchase notification:', notifyError)
    }

    revalidatePath('/pricing', 'page')
    revalidatePath('/candidates', 'page')
    revalidatePath('/dashboard', 'page')

    return {
      success: true,
      wallet: {
        interviewCredits: newInterviewCredits,
        contactUnlockCredits: newContactUnlockCredits,
      },
    }
  } catch (error: any) {
    console.error('Error processing mock purchase:', error)
    return {
      success: false,
      error: error?.message || 'Failed to process purchase. Please try again.',
    }
  }
}



