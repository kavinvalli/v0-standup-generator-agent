import { createClient } from "@/lib/supabase/server"
import { SettingsForm } from "@/components/settings-form"
import { DangerZone } from "@/components/danger-zone"

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Get user preferences
  const { data: preferences } = await supabase
    .from("preferences")
    .select("*")
    .eq("user_id", user?.id)
    .single()

  // Get GitHub connection status
  const { data: githubToken } = await supabase
    .from("github_tokens")
    .select("github_username")
    .eq("user_id", user?.id)
    .single()

  return (
    <div className="container mx-auto py-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your preferences and connected accounts
        </p>
      </div>

      <div className="space-y-8">
        <SettingsForm 
          preferences={preferences || {
            default_format: "plain",
            default_time_range: "24h",
          }}
        />

        <DangerZone 
          isGitHubConnected={!!githubToken}
          githubUsername={githubToken?.github_username}
        />
      </div>
    </div>
  )
}
