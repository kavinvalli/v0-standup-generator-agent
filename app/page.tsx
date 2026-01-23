import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import { 
  Github, 
  Sparkles, 
  Clock, 
  Copy, 
  History as HistoryIcon,
  ArrowRight,
  CheckCircle2
} from "lucide-react"

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect("/dashboard")
  }

  const features = [
    {
      icon: Github,
      title: "GitHub Integration",
      description: "Connect via OAuth to fetch your commits and PRs automatically"
    },
    {
      icon: Sparkles,
      title: "AI-Powered Summaries",
      description: "Intelligent parsing of your activity into readable standup updates"
    },
    {
      icon: Clock,
      title: "Flexible Time Ranges",
      description: "Pull activity from last 24h, 48h, week, or since your last standup"
    },
    {
      icon: Copy,
      title: "Multiple Formats",
      description: "Export as plain text, Markdown, or Slack-formatted messages"
    },
    {
      icon: HistoryIcon,
      title: "Standup History",
      description: "Save and review your past standups anytime"
    },
    {
      icon: CheckCircle2,
      title: "Fully Editable",
      description: "Edit generated content before copying or saving"
    }
  ]

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-primary-foreground">S</span>
            </div>
            <span className="font-semibold">Standup Generator</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/auth/login">Sign In</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/auth/sign-up">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="container py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4">
              AI-Powered Developer Tool
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl text-balance">
              Generate Daily Standups from Your GitHub Activity
            </h1>
            <p className="mt-6 text-lg text-muted-foreground text-pretty max-w-2xl mx-auto">
              Stop wasting time writing standups manually. Connect your GitHub, 
              select your repos, and let AI summarize your work in seconds.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/auth/sign-up">
                  Start Free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/auth/login">Sign In</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="container py-24 border-t">
          <div className="mx-auto max-w-5xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight">
                Everything you need for effortless standups
              </h2>
              <p className="mt-4 text-muted-foreground">
                Built for developers who value their time
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div 
                  key={feature.title}
                  className="relative rounded-lg border p-6 hover:border-primary/50 transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mb-4">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container py-24 border-t">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight mb-4">
              Ready to save time on standups?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join developers who generate their standups in seconds, not minutes.
            </p>
            <Button size="lg" asChild>
              <Link href="/auth/sign-up">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container flex items-center justify-between text-sm text-muted-foreground">
          <p>Built with Next.js, Supabase, and AI</p>
          <p>Standup Generator</p>
        </div>
      </footer>
    </div>
  )
}
