import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { WaitlistForm } from '@/components/waitlist-form'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <span className="text-xl font-bold">DriftMon</span>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container flex flex-col items-center gap-8 py-24 text-center">
        <h1 className="max-w-3xl text-5xl font-bold tracking-tight">
          Detect compliance drift before it becomes a problem
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Monitor your policies against live sources. Get alerted when configurations
          drift from your compliance baseline. Resolve findings before auditors find them.
        </p>
        <div className="flex gap-4">
          <Link href="/signup">
            <Button size="lg">Start Free</Button>
          </Link>
          <Link href="#pricing">
            <Button size="lg" variant="outline">
              View Pricing
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-muted/50 py-20">
        <div className="container">
          <h2 className="mb-12 text-center text-3xl font-bold">How it works</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                title: 'Define Policies',
                desc: 'Point to a URL or paste text that defines your compliance baseline.',
              },
              {
                title: 'Schedule Checks',
                desc: 'Run drift checks daily, weekly, or monthly. We compare against your baseline.',
              },
              {
                title: 'Resolve Findings',
                desc: 'Get findings ranked by severity. Fix issues and mark them resolved.',
              },
            ].map((f) => (
              <div key={f.title} className="rounded-lg border bg-card p-6">
                <h3 className="mb-2 text-lg font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20">
        <div className="container">
          <h2 className="mb-12 text-center text-3xl font-bold">Simple pricing</h2>
          <div className="mx-auto grid max-w-3xl gap-8 md:grid-cols-2">
            <div className="rounded-lg border p-8">
              <h3 className="text-xl font-bold">Free</h3>
              <p className="mt-2 text-3xl font-bold">$0<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
              <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                <li>3 policies</li>
                <li>5 checks</li>
                <li>20 runs / month</li>
              </ul>
              <Link href="/signup" className="mt-8 block">
                <Button variant="outline" className="w-full">Get Started</Button>
              </Link>
            </div>
            <div className="rounded-lg border border-primary p-8">
              <h3 className="text-xl font-bold">Pro</h3>
              <p className="mt-2 text-3xl font-bold">$29<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
              <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                <li>100 policies</li>
                <li>500 checks</li>
                <li>10,000 runs / month</li>
              </ul>
              <Link href="/signup" className="mt-8 block">
                <Button className="w-full">Upgrade to Pro</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Waitlist */}
      <section className="border-t bg-muted/50 py-20">
        <div className="container max-w-md text-center">
          <h2 className="mb-4 text-2xl font-bold">Join the waitlist</h2>
          <p className="mb-8 text-muted-foreground">
            Get early access and updates on new features.
          </p>
          <WaitlistForm />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container text-center text-sm text-muted-foreground">
          Compliance Drift Monitor &mdash; Built with the Kernel
        </div>
      </footer>
    </div>
  )
}
