import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Link } from '@/i18n/routing'
import { HomepageNavbarWrapper } from '@/components/homepage/NavbarWrapper'
import { Newsletter } from '@/components/homepage/blocks/Newsletter'
import { Footer } from '@/components/homepage/blocks/Footer'
import { HomepageSection } from '@/components/homepage/HomepageSection'
import { CandidateCard } from '@/components/homepage/blocks/Candidates'
import { AddToInterviewButton } from '@/components/employer/AddToInterviewButton'
import { canViewFullCandidates, canRequestCandidateInterview } from '@/lib/candidates/access'
import { getCandidateDetail } from '@/lib/candidates/candidate-detail'
import { getCandidates } from '@/lib/payload/candidates'
import { formatExperience, getNationalityFlag } from '@/lib/utils/candidate-utils'
import { getPackageLabelKey } from '@/lib/billing'
import { getCurrentUserType } from '@/lib/currentUserType'
import { cn } from '@/lib/utils'
import { getServerSideURL } from '@/utilities/getURL'
import { Button } from '@/components/ui/button'
import { getLocale, getTranslations } from 'next-intl/server'

// ============================================================================
// Types
// ============================================================================

type Args = {
  params: Promise<{
    id: string
  }>
}

// ============================================================================
// Metadata
// ============================================================================

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { id } = await paramsPromise
  const candidateId = parseInt(id, 10)
  const t = await getTranslations('candidateDetail')
  const locale = await getLocale()

  if (isNaN(candidateId)) {
    return {
      title: t('notFoundTitle'),
      description: t('notFoundDescription'),
    }
  }

  const candidate = await getCandidateDetail(candidateId, locale)

  if (!candidate) {
    return {
      title: t('notFoundTitle'),
      description: t('notFoundDescription'),
    }
  }

  const fullName = `${candidate.firstName} ${candidate.lastName}`
  const baseUrl = getServerSideURL().replace(/\/$/, '')

  return {
    metadataBase: new URL(baseUrl),
    title: `${fullName} – ${candidate.jobTitle} | Ready to Work`,
    description: `View ${fullName}'s profile. ${candidate.jobTitle} with ${formatExperience(candidate.experienceYears)} experience in ${candidate.location}.`,
    alternates: { canonical: `${baseUrl}/${locale}/candidates/${id}` },
  }
}

// ============================================================================
// Info Card Component
// ============================================================================

interface InfoCardProps {
  title: string
  children: React.ReactNode
  className?: string
}

function InfoCard({ title, children, className }: InfoCardProps) {
  return (
    <div
      className={cn(
        'bg-white border border-[#d9d9d9] rounded-2xl p-5 sm:p-6 flex flex-col gap-3',
        className,
      )}
    >
      <p className="font-inter font-semibold text-[#4644b8] text-base sm:text-lg leading-[100%] uppercase tracking-wide">
        {title}
      </p>
      <div className="h-px bg-[#d9d9d9] w-full" />
      <div className="font-inter font-medium text-[#16252d] text-sm sm:text-base leading-[140%]">
        {children}
      </div>
    </div>
  )
}

// ============================================================================
// Page Component
// ============================================================================

export default async function CandidateDetailPage({ params: paramsPromise }: Args) {
  const { id } = await paramsPromise
  const candidateId = parseInt(id, 10)
  const locale = await getLocale()

  if (isNaN(candidateId)) {
    notFound()
  }

  const candidate = await getCandidateDetail(candidateId, locale)

  if (!candidate) {
    notFound()
  }

  const userType = await getCurrentUserType()
  // Employers + staff (moderator/admin) see full profiles; only employers can request interviews
  const hasEmployerAccess = canViewFullCandidates(userType?.kind)
  const canRequestInterview = canRequestCandidateInterview(userType?.kind)

  // Fetch similar candidates only when employer (for "Similar Candidates" block)
  const { candidates: allCandidates } = await getCandidates({ limit: 5 })
  const similarCandidates = hasEmployerAccess
    ? allCandidates.filter((c) => c.id !== candidateId).slice(0, 4)
    : []

  const fullName = `${candidate.firstName} ${candidate.lastName}`
  const profileImage = candidate.profilePictureUrl ?? null
  const flagImage = getNationalityFlag(candidate.nationality)
  const t = await getTranslations('candidateDetail')

  // Visa status labels
  const visaStatusLabels: Record<string, string> = {
    active: t('visaActive'),
    expired: t('visaExpired'),
    nearly_expired: t('visaNearlyExpired'),
    none: t('visaNone'),
  }

  const workTypeLabels: Record<string, string> = {
    'full-time': t('workTypeFullTime'),
    'part-time': t('workTypePartTime'),
    contract: t('workTypeContract'),
    freelance: t('workTypeFreelance'),
    any: t('workTypeAny'),
  }

  const shiftLabels: Record<string, string> = {
    day: t('shiftDay'),
    night: t('shiftNight'),
    rotating: t('shiftRotating'),
    any: t('shiftAny'),
  }

  const benefitLabels: Record<string, string> = {
    health_insurance: t('benefitHealthInsurance'),
    accommodation: t('benefitAccommodation'),
    transportation: t('benefitTransportation'),
    annual_leave: t('benefitAnnualLeave'),
    end_of_service: t('benefitEndOfService'),
    training: t('benefitTraining'),
    performance_bonus: t('benefitPerformanceBonus'),
    overtime_pay: t('benefitOvertimePay'),
    meal_allowance: t('benefitMealAllowance'),
    other: t('benefitOther'),
  }

  const formatDate = (value: string | null | undefined) => {
    if (!value) return null
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  // Languages as list
  const languagesList = candidate.languages
    .split(',')
    .map((lang) => lang.trim())
    .filter(Boolean)

  const packageLabelKey = getPackageLabelKey(candidate.billingClass)
  const packageClass = packageLabelKey
    ? String(candidate.billingClass).toUpperCase().trim()
    : null
  const packageLabel = packageLabelKey
    ? t(packageLabelKey as 'packageEssential' | 'packageSkilled' | 'packageSpecialty' | 'packageElite' | 'packageSaudiNationals')
    : null

  const prefs = candidate.jobPreferences
  const benefits = candidate.preferredBenefits

  // Locked view for non-employers: teaser + CTA only
  if (!hasEmployerAccess) {
    const t = await getTranslations('candidatesPage')
    return (
      <div className="min-h-screen bg-white overflow-x-hidden">
        <HomepageNavbarWrapper />
        <HomepageSection className="pt-28 sm:pt-32 md:pt-36 lg:pt-40 pb-12 sm:pb-16 md:pb-20">
          <div className="flex flex-col items-center justify-center max-w-lg mx-auto text-center py-12">
            <CandidateCard
              name={fullName}
              jobTitle={candidate.jobTitle}
              experience={formatExperience(candidate.experienceYears)}
              nationality={candidate.nationality}
              nationalityFlag={flagImage}
              location={candidate.location}
              profileImage={profileImage}
              firstName={candidate.firstName}
              lastName={candidate.lastName}
              billingClass={candidate.billingClass}
              locked
              displayLabel={candidate.jobTitle}
            />
            <div className="mt-8 space-y-4">
              <p className="text-base sm:text-lg font-medium text-[#16252d]">
                {t('employerOnlyViewCandidates')}
              </p>
              <Link href="/employer/register">
                <Button className="bg-[#4644b8] hover:bg-[#3a3aa0] text-white rounded-full h-11 px-8 text-sm sm:text-base font-bold uppercase cursor-pointer">
                  {t('signInAsEmployer')}
                </Button>
              </Link>
            </div>
          </div>
        </HomepageSection>
        <Newsletter />
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <HomepageNavbarWrapper />

      {/* Main Content */}
      <HomepageSection className="pt-28 sm:pt-32 md:pt-36 lg:pt-40 pb-12 sm:pb-16 md:pb-20">
        {/* Top Section: Candidate Card + Info Cards */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 xl:gap-10">
          {/* Left: Candidate Card + Button */}
          <div className="flex flex-col items-center lg:items-start w-full lg:w-auto">
            <CandidateCard
              name={fullName}
              jobTitle={candidate.jobTitle}
              experience={formatExperience(candidate.experienceYears)}
              nationality={candidate.nationality}
              nationalityFlag={flagImage}
              location={candidate.location}
              profileImage={profileImage}
              firstName={candidate.firstName}
              lastName={candidate.lastName}
              billingClass={candidate.billingClass}
            />

            {/* Add to Interview Button */}
            {canRequestInterview && <AddToInterviewButton candidate={candidate} />}
          </div>

          {/* Right: Info Cards Grid */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-6 content-start">
            <InfoCard title={t('dateOfBirth')}>
              {formatDate(candidate.dob) ?? '—'}
            </InfoCard>

            <InfoCard title={t('nationality')}>{candidate.nationality}</InfoCard>

            <InfoCard title={t('currentlyInKSA')}>
              {candidate.currentlyInKSA ? t('yes') : t('no')}
            </InfoCard>

            <InfoCard title={t('visaStatus')}>
              {visaStatusLabels[candidate.visaStatus]}
            </InfoCard>

            {candidate.visaProfession && (
              <InfoCard title={t('visaProfession')}>{candidate.visaProfession}</InfoCard>
            )}

            {candidate.visaExpiry && (
              <InfoCard title={t('visaExpiry')}>
                {formatDate(candidate.visaExpiry) ?? candidate.visaExpiry}
              </InfoCard>
            )}

            <InfoCard title={t('jobName')}>{candidate.jobTitle}</InfoCard>

            <InfoCard title={t('yearsOfExperience')}>
              {formatExperience(candidate.experienceYears)}
            </InfoCard>

            <InfoCard title={t('industryExperience')}>
              {candidate.industryExperience || '—'}
            </InfoCard>

            <InfoCard title={t('yearsInSaudi')}>
              {candidate.saudiExperience} {t('yearsSuffix')}
            </InfoCard>

            {candidate.currentEmployer && (
              <InfoCard title={t('currentEmployer')}>{candidate.currentEmployer}</InfoCard>
            )}

            <InfoCard title={t('availabilityDate')}>
              {formatDate(candidate.availabilityDate) ?? candidate.availabilityDate}
            </InfoCard>

            <InfoCard title={t('languages')}>
              <ul className="list-disc list-inside space-y-1">
                {languagesList.map((lang, idx) => (
                  <li key={idx}>{lang}</li>
                ))}
              </ul>
            </InfoCard>

            {/* Full job matrix path (discipline, category, subcategory, skill) at signup */}
            <InfoCard title={t('careerPathway')} className="sm:col-span-2">
              <div className="flex flex-col gap-3">
                {packageClass && packageLabel && (
                  <span
                    className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#4644b8]/30 bg-[#ececff] px-3 py-1 text-xs sm:text-sm font-semibold uppercase tracking-wide text-[#4644b8]"
                    title={t('package')}
                  >
                    <span>{packageClass}</span>
                    <span aria-hidden="true">·</span>
                    <span>{packageLabel}</span>
                  </span>
                )}
                <p className="break-words leading-relaxed">
                  {candidate.jobMatrixSelection ?? t('careerPathwayNotSpecified')}
                </p>
              </div>
            </InfoCard>
          </div>
        </div>

        {prefs && (
          <div className="mt-8 sm:mt-10 lg:mt-12">
            <InfoCard title={t('jobPreferences')} className="w-full">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prefs.preferredJobTitle && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-[#757575] mb-1">
                      {t('preferredJobTitle')}
                    </dt>
                    <dd>{prefs.preferredJobTitle}</dd>
                  </div>
                )}
                {prefs.preferredLocation && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-[#757575] mb-1">
                      {t('preferredLocation')}
                    </dt>
                    <dd>{prefs.preferredLocation}</dd>
                  </div>
                )}
                {prefs.preferredSalary && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-[#757575] mb-1">
                      {t('preferredSalary')}
                    </dt>
                    <dd>{prefs.preferredSalary}</dd>
                  </div>
                )}
                {prefs.workType && prefs.workType !== 'any' && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-[#757575] mb-1">
                      {t('workType')}
                    </dt>
                    <dd>{workTypeLabels[prefs.workType] ?? prefs.workType}</dd>
                  </div>
                )}
                {prefs.shiftPreference && prefs.shiftPreference !== 'any' && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-[#757575] mb-1">
                      {t('shiftPreference')}
                    </dt>
                    <dd>{shiftLabels[prefs.shiftPreference] ?? prefs.shiftPreference}</dd>
                  </div>
                )}
              </dl>
            </InfoCard>
          </div>
        )}

        {benefits.length > 0 && (
          <div className="mt-6 sm:mt-8">
            <InfoCard title={t('jobBenefits')} className="w-full">
              <ul className="list-disc list-inside space-y-1">
                {benefits.map((item, idx) => (
                  <li key={item.id || `${item.benefit}-${idx}`}>
                    {item.benefit === 'other' && item.otherBenefit
                      ? item.otherBenefit
                      : benefitLabels[item.benefit] ?? item.benefit}
                  </li>
                ))}
              </ul>
            </InfoCard>
          </div>
        )}

        {candidate.aboutMe && (
          <div className="mt-6 sm:mt-8">
            <InfoCard title={t('aboutMe')} className="w-full">
              <p className="whitespace-pre-wrap">{candidate.aboutMe}</p>
            </InfoCard>
          </div>
        )}

        {candidate.education.length > 0 && (
          <div className="mt-6 sm:mt-8">
            <InfoCard title={t('education')} className="w-full">
              <div className="space-y-6">
                {candidate.education.map((entry, index) => (
                  <div key={`${entry.degree}-${entry.institution}-${index}`} className="space-y-2">
                    <p className="font-semibold text-[#2c2c2c] text-sm sm:text-base leading-[140%]">
                      {entry.degree}
                      {entry.fieldOfStudy ? ` — ${entry.fieldOfStudy}` : ''}
                    </p>
                    <p className="text-sm text-[#515151]">{entry.institution}</p>
                    {entry.graduationYear != null && (
                      <p className="text-xs sm:text-sm text-[#9a9a9a] uppercase">
                        {entry.graduationYear}
                      </p>
                    )}
                    {entry.description?.trim() && (
                      <p className="whitespace-pre-wrap text-sm sm:text-base leading-[140%] text-[#2c2c2c]">
                        {entry.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </InfoCard>
          </div>
        )}
      </HomepageSection>

      {/* Similar Candidates Section */}
      {similarCandidates.length > 0 && (
        <HomepageSection className="py-12 sm:py-16 md:py-20 bg-[rgba(175,183,255,0.1)]">
          <h2 className="font-inter font-semibold text-[#16252d] text-xl sm:text-2xl md:text-3xl leading-[120%] mb-6 sm:mb-8 md:mb-10 lg:mb-12">
            {t('similarCandidates')}
          </h2>

          <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
            {similarCandidates.map((similar) => (
              <a
                key={similar.id}
                href={`/candidates/${similar.id}`}
                className="block hover:opacity-90 transition-opacity"
              >
                <CandidateCard
                  name={`${similar.firstName} ${similar.lastName}`}
                  jobTitle={similar.jobTitle}
                  experience={formatExperience(similar.experienceYears)}
                  nationality={similar.nationality}
                  nationalityFlag={getNationalityFlag(similar.nationality)}
                  location={similar.location}
                  profileImage={similar.profilePictureUrl ?? null}
                  firstName={similar.firstName}
                  lastName={similar.lastName}
                  billingClass={similar.billingClass}
                />
              </a>
            ))}
          </div>
        </HomepageSection>
      )}

      <Newsletter />
      <Footer />
    </div>
  )
}
