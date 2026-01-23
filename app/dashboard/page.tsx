import { createClient } from "@/lib/supabase/server"
import { GitHubConnect } from "@/components/github-connect"
import { RepoSelector } from "@/components/repo-selector"
import { StandupGenerator } from "@/components/standup-generator"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Check if GitHub is connected
  const { data: githubToken } = await supabase
    .from("github_tokens")
    .select("github_username")
    .eq("user_id", user?.id)
    .single()

  const isGitHubConnected = !!githubToken
  const githubUsername = githubToken?.github_username

  // Get tracked repos count
  const { count: trackedReposCount } = await supabase
    .from("tracked_repos")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user?.id)

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Generate Standup</h1>
        <p className="text-muted-foreground">
          Create your daily standup update from your recent GitHub activity
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column - Setup */}
        <div className="space-y-6">
          <GitHubConnect 
            isConnected={isGitHubConnected} 
            username={githubUsername} 
          />
          
          {isGitHubConnected && <RepoSelector />}
        </div>

        {/* Right column - Generator */}
        <div className="lg:col-span-2">
          <StandupGenerator 
            isGitHubConnected={isGitHubConnected}
            hasTrackedRepos={(trackedReposCount || 0) > 0}
          />
        </div>
      </div>
    </div>
  )
}
