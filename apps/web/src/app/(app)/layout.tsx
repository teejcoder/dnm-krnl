import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireUser, orgService } from '@dnm/kernel/server'
import { OrgSwitcher } from '@/components/org-switcher'
import { UserNav } from '@/components/user-nav'
import {
  LayoutDashboard,
  FileText,
  CheckCircle,
  AlertTriangle,
  CreditCard,
  Settings,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/policies', label: 'Policies', icon: FileText },
  { href: '/checks', label: 'Checks', icon: CheckCircle },
  { href: '/findings', label: 'Findings', icon: AlertTriangle },
  { href: '/billing', label: 'Billing', icon: CreditCard },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  let user
  try {
    user = await requireUser(supabase)
  } catch {
    redirect('/login')
  }

  const memberships = await orgService.listOrgs(supabase, user.id)

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('active_org_id, display_name')
    .eq('id', user.id)
    .single()

  // If no active org and not on onboarding, redirect to onboarding
  if (!profile?.active_org_id) {
    // Allow onboarding page access without active org
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r bg-muted/30">
        <div className="flex h-16 items-center border-b px-4">
          <Link href="/dashboard" className="text-lg font-bold">
            DriftMon
          </Link>
        </div>

        <div className="border-b p-4">
          <OrgSwitcher
            memberships={memberships.map((m) => ({
              orgId: m.org_id,
              orgName: m.org?.name ?? 'Unknown',
              role: m.role,
            }))}
            activeOrgId={profile?.active_org_id ?? null}
          />
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="border-t p-4">
          <UserNav
            email={user.email ?? ''}
            displayName={profile?.display_name ?? user.email ?? ''}
          />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="container max-w-5xl py-8">{children}</div>
      </main>
    </div>
  )
}
