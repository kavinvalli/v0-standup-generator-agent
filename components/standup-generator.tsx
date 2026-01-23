"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Loader2, 
  Sparkles, 
  Copy, 
  Check, 
  RefreshCw,
  Save,
  Clock,
  AlertCircle
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface StandupGeneratorProps {
  isGitHubConnected: boolean
  hasTrackedRepos: boolean
}

interface StandupData {
  yesterday: string
  today: string
  blockers: string
}

type TimeRange = "24h" | "48h" | "week" | "last_standup"
type OutputFormat = "plain" | "markdown" | "slack"

export function StandupGenerator({ isGitHubConnected, hasTrackedRepos }: StandupGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [timeRange, setTimeRange] = useState<TimeRange>("24h")
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("plain")
  const [standup, setStandup] = useState<StandupData>({
    yesterday: "",
    today: "",
    blockers: "",
  })
  const [activitySummary, setActivitySummary] = useState<{
    commits: number
    prs: number
    repos: string[]
  } | null>(null)

  const canGenerate = isGitHubConnected && hasTrackedRepos

  const handleGenerate = async () => {
    setIsGenerating(true)
    setActivitySummary(null)
    
    try {
      // First fetch activity
      const activityRes = await fetch(`/api/github/activity?range=${timeRange}`)
      const activityData = await activityRes.json()

      if (!activityRes.ok) {
        throw new Error(activityData.error || "Failed to fetch activity")
      }

      setActivitySummary({
        commits: activityData.commits?.length || 0,
        prs: activityData.pullRequests?.length || 0,
        repos: [...new Set([
          ...(activityData.commits?.map((c: { repo: string }) => c.repo) || []),
          ...(activityData.pullRequests?.map((p: { repo: string }) => p.repo) || [])
        ])] as string[]
      })

      // Then generate standup with AI
      const generateRes = await fetch("/api/standup/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commits: activityData.commits,
          pullRequests: activityData.pullRequests,
          format: outputFormat,
        }),
      })

      const generateData = await generateRes.json()

      if (!generateRes.ok) {
        throw new Error(generateData.error || "Failed to generate standup")
      }

      setStandup({
        yesterday: generateData.yesterday || "",
        today: generateData.today || "",
        blockers: generateData.blockers || "",
      })
    } catch (error) {
      console.error("Generation error:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  const getFormattedStandup = () => {
    const { yesterday, today, blockers } = standup
    
    if (outputFormat === "markdown") {
      return `## Daily Standup

### Yesterday
${yesterday || "_No updates_"}

### Today
${today || "_No plans yet_"}

### Blockers
${blockers || "_No blockers_"}`
    }
    
    if (outputFormat === "slack") {
      return `*Daily Standup*

*Yesterday:*
${yesterday || "_No updates_"}

*Today:*
${today || "_No plans yet_"}

*Blockers:*
${blockers || "_No blockers_"}`
    }

    // Plain text
    return `DAILY STANDUP

Yesterday:
${yesterday || "No updates"}

Today:
${today || "No plans yet"}

Blockers:
${blockers || "No blockers"}`
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(getFormattedStandup())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await fetch("/api/standup/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          yesterday: standup.yesterday,
          today: standup.today,
          blockers: standup.blockers,
          format: outputFormat,
        }),
      })
    } catch (error) {
      console.error("Save error:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const hasContent = standup.yesterday || standup.today || standup.blockers

  if (!canGenerate) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-base">Standup Generator</CardTitle>
          <CardDescription>
            {!isGitHubConnected 
              ? "Connect your GitHub account to get started"
              : "Select at least one repository to track"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <AlertCircle className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground max-w-sm">
              {!isGitHubConnected 
                ? "Connect GitHub on the left to fetch your commits and pull requests."
                : "Select repositories from the left panel to include in your standup."}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Standup Generator</CardTitle>
            <CardDescription>
              Generate your standup from recent activity
            </CardDescription>
          </div>
          {activitySummary && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {activitySummary.commits} commits
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {activitySummary.prs} PRs
              </Badge>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="time-range" className="text-sm whitespace-nowrap">
              Time range:
            </Label>
            <Select value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
              <SelectTrigger id="time-range" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Last 24 hours</SelectItem>
                <SelectItem value="48h">Last 48 hours</SelectItem>
                <SelectItem value="week">Last week</SelectItem>
                <SelectItem value="last_standup">Since last standup</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="output-format" className="text-sm whitespace-nowrap">
              Format:
            </Label>
            <Select value={outputFormat} onValueChange={(v) => setOutputFormat(v as OutputFormat)}>
              <SelectTrigger id="output-format" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="plain">Plain Text</SelectItem>
                <SelectItem value="markdown">Markdown</SelectItem>
                <SelectItem value="slack">Slack</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={isGenerating}
            className="ml-auto"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Standup
              </>
            )}
          </Button>
        </div>

        {/* Editor */}
        <Tabs defaultValue="yesterday" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="yesterday" className="gap-2">
              <Clock className="h-3 w-3" />
              Yesterday
            </TabsTrigger>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="blockers">Blockers</TabsTrigger>
          </TabsList>
          <TabsContent value="yesterday" className="mt-4">
            <Textarea
              placeholder="What did you complete yesterday?"
              value={standup.yesterday}
              onChange={(e) => setStandup({ ...standup, yesterday: e.target.value })}
              className="min-h-32 resize-none font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground mt-2">
              AI will summarize your commits and merged PRs here
            </p>
          </TabsContent>
          <TabsContent value="today" className="mt-4">
            <Textarea
              placeholder="What are you planning to work on today?"
              value={standup.today}
              onChange={(e) => setStandup({ ...standup, today: e.target.value })}
              className="min-h-32 resize-none font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Add your plans for today (open PRs will be suggested)
            </p>
          </TabsContent>
          <TabsContent value="blockers" className="mt-4">
            <Textarea
              placeholder="Any blockers or issues? (Leave empty if none)"
              value={standup.blockers}
              onChange={(e) => setStandup({ ...standup, blockers: e.target.value })}
              className="min-h-32 resize-none font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground mt-2">
              List any blockers preventing you from making progress
            </p>
          </TabsContent>
        </Tabs>

        {/* Preview */}
        {hasContent && (
          <div className="rounded-lg border bg-muted/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">Preview</Label>
              <Badge variant="outline" className="text-xs capitalize">
                {outputFormat}
              </Badge>
            </div>
            <pre className="text-sm whitespace-pre-wrap font-mono text-muted-foreground">
              {getFormattedStandup()}
            </pre>
          </div>
        )}

        {/* Actions */}
        {hasContent && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={handleGenerate} disabled={isGenerating}>
              <RefreshCw className={`mr-2 h-3 w-3 ${isGenerating ? "animate-spin" : ""}`} />
              Regenerate
            </Button>
            <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
              ) : (
                <Save className="mr-2 h-3 w-3" />
              )}
              Save to History
            </Button>
            <Button size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="mr-2 h-3 w-3" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-2 h-3 w-3" />
                  Copy to Clipboard
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
