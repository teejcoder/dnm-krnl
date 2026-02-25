import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@dnm/kernel/server'
import { CreateOrgStep } from '@/components/onboarding/create-org-step'
import { CreatePolicyStep } from '@/components/onboarding/create-policy-step'
import { CreateCheckStep } from '@/components/onboarding/create-check-step'
import { RunCheckStep } from '@/components/onboarding/run-check-step'

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>
}) {
  const supabase = await createClient()
  const user = await requireUser(supabase)

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('active_org_id')
    .eq('id', user.id)
    .single()

  const params = await searchParams
  const step = parseInt(params.step ?? '1', 10)

  // Determine actual step based on state
  if (!profile?.active_org_id && step > 1) {
    redirect('/onboarding?step=1')
  }

  // If user already has an org and tries step 1, skip to appropriate step
  if (profile?.active_org_id && step === 1) {
    // Check if they have policies
    const { count: policyCount } = await supabase
      .from('compliance_policies')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', profile.active_org_id)
    if (!policyCount || policyCount === 0) redirect('/onboarding?step=2')

    const { count: checkCount } = await supabase
      .from('compliance_checks')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', profile.active_org_id)
    if (!checkCount || checkCount === 0) redirect('/onboarding?step=3')

    redirect('/dashboard')
  }

  // Load policies for step 3
  let policies: { id: string; title: string }[] = []
  if (step >= 3 && profile?.active_org_id) {
    const { data } = await supabase
      .from('compliance_policies')
      .select('id, title')
      .eq('org_id', profile.active_org_id)
    policies = data ?? []
  }

  const steps = ['Create Org', 'Add Policy', 'Add Check', 'Run Check']

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Get Started</h1>
        <p className="mt-2 text-muted-foreground">
          Complete these steps to start monitoring compliance drift.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex gap-2">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`flex-1 rounded-full py-1 text-center text-xs font-medium ${
              i + 1 <= step
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            {s}
          </div>
        ))}
      </div>

      {step === 1 && <CreateOrgStep />}
      {step === 2 && <CreatePolicyStep />}
      {step === 3 && <CreateCheckStep policies={policies} />}
      {step === 4 && <RunCheckStep />}
    </div>
  )
}
