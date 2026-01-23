import { NextRequest, NextResponse } from "next/server"
import { generateObject } from "ai"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"

const standupSchema = z.object({
  yesterday: z.string().describe("A concise summary of completed work based on commits and merged PRs"),
  today: z.string().describe("Suggested tasks based on open PRs and recent work patterns"),
  blockers: z.string().describe("Any potential blockers identified from failed builds or stale PRs"),
})

interface Commit {
  message: string
  repo: string
  sha: string
  date: string
}

interface PullRequest {
  title: string
  repo: string
  number: number
  state: string
  merged: boolean
  body?: string
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { commits, pullRequests, format } = await request.json() as {
      commits: Commit[]
      pullRequests: PullRequest[]
      format: string
    }

    // Build the prompt with activity data
    const commitSummary = commits.length > 0
      ? commits.map((c: Commit) => `- ${c.message} (${c.repo})`).join("\n")
      : "No commits in this period"

    const prSummary = pullRequests.length > 0
      ? pullRequests.map((pr: PullRequest) => 
          `- ${pr.title} (${pr.repo}#${pr.number}) - ${pr.merged ? "merged" : pr.state}`
        ).join("\n")
      : "No pull requests in this period"

    const openPRs = pullRequests.filter((pr: PullRequest) => pr.state === "open" && !pr.merged)

    const prompt = `You are a helpful assistant that generates daily standup updates for software developers.

Based on the following GitHub activity, generate a concise and professional standup update.

COMMITS:
${commitSummary}

PULL REQUESTS:
${prSummary}

Guidelines:
- For "yesterday": Summarize completed work from commits and merged PRs. Group related work together. Be concise but specific.
- For "today": Suggest continuing work on open PRs (${openPRs.length} open). If no open PRs, suggest general continuation of recent work themes.
- For "blockers": Only mention if there are stale PRs (open > 3 days) or patterns suggesting issues. Say "None" if everything looks normal.
- Use bullet points for multiple items
- Keep each section to 2-4 bullet points maximum
- Be professional but conversational
- Format for ${format === "slack" ? "Slack (use *bold* for emphasis)" : format === "markdown" ? "Markdown" : "plain text"}`

    const result = await generateObject({
      model: "anthropic/claude-sonnet-4-20250514",
      schema: standupSchema,
      prompt,
    })

    return NextResponse.json(result.object)
  } catch (error) {
    console.error("Standup generation error:", error)
    return NextResponse.json(
      { error: "Failed to generate standup" },
      { status: 500 }
    )
  }
}
