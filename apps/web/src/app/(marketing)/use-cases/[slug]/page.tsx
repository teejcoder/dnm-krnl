import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useCases } from '@/lib/use-cases'

export function generateStaticParams() {
  return useCases.map((uc) => ({ slug: uc.slug }))
}

export default async function UseCasePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const useCase = useCases.find((uc) => uc.slug === slug)
  if (!useCase) notFound()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="text-xl font-bold">DriftMon</Link>
          <Link href="/signup"><Button>Get Started</Button></Link>
        </div>
      </header>
      <main className="container max-w-2xl py-16">
        <h1 className="text-4xl font-bold">{useCase.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{useCase.description}</p>
        <div className="mt-8 prose prose-neutral">
          <p>{useCase.body}</p>
        </div>
        <div className="mt-12">
          <Link href="/signup"><Button size="lg">Start monitoring for free</Button></Link>
        </div>
      </main>
    </div>
  )
}
