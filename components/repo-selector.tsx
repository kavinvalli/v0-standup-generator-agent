"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Loader2, Search, GitBranch, Star, RefreshCw } from "lucide-react"
import useSWR, { mutate } from "swr"

interface Repo {
  id: number
  name: string
  full_name: string
  description: string | null
  stargazers_count: number
  language: string | null
  private: boolean
  updated_at: string
}

interface TrackedRepo {
  id: string
  repo_id: number
  repo_name: string
  repo_full_name: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function RepoSelector() {
  const [search, setSearch] = useState("")
  const [selectedRepos, setSelectedRepos] = useState<Set<number>>(new Set())
  const [isSaving, setIsSaving] = useState(false)

  const { data: reposData, error: reposError, isLoading: reposLoading } = useSWR<{ repos: Repo[] }>(
    "/api/github/repos",
    fetcher
  )

  const { data: trackedData, isLoading: trackedLoading } = useSWR<{ repos: TrackedRepo[] }>(
    "/api/github/tracked",
    fetcher
  )

  useEffect(() => {
    if (trackedData?.repos) {
      setSelectedRepos(new Set(trackedData.repos.map((r) => r.repo_id)))
    }
  }, [trackedData])

  const repos = reposData?.repos || []
  const filteredRepos = repos.filter(
    (repo) =>
      repo.name.toLowerCase().includes(search.toLowerCase()) ||
      repo.full_name.toLowerCase().includes(search.toLowerCase())
  )

  const toggleRepo = (repoId: number) => {
    const newSelected = new Set(selectedRepos)
    if (newSelected.has(repoId)) {
      newSelected.delete(repoId)
    } else {
      newSelected.add(repoId)
    }
    setSelectedRepos(newSelected)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const selectedRepoData = repos
        .filter((repo) => selectedRepos.has(repo.id))
        .map((repo) => ({
          repo_id: repo.id,
          repo_name: repo.name,
          repo_full_name: repo.full_name,
        }))

      await fetch("/api/github/tracked", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repos: selectedRepoData }),
      })

      mutate("/api/github/tracked")
    } catch (error) {
      console.error("Failed to save repos:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const hasChanges = () => {
    if (!trackedData?.repos) return selectedRepos.size > 0
    const trackedSet = new Set(trackedData.repos.map((r) => r.repo_id))
    if (trackedSet.size !== selectedRepos.size) return true
    for (const id of selectedRepos) {
      if (!trackedSet.has(id)) return true
    }
    return false
  }

  if (reposError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Repositories</CardTitle>
          <CardDescription className="text-destructive">
            Failed to load repositories. Please reconnect your GitHub account.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Select Repositories</CardTitle>
            <CardDescription>
              Choose which repos to include in your standup
            </CardDescription>
          </div>
          {selectedRepos.size > 0 && (
            <Badge variant="secondary">{selectedRepos.size} selected</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search repositories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {reposLoading || trackedLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <ScrollArea className="h-64 rounded-md border">
              <div className="p-2 space-y-1">
                {filteredRepos.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No repositories found
                  </p>
                ) : (
                  filteredRepos.map((repo) => (
                    <label
                      key={repo.id}
                      className="flex items-center gap-3 rounded-md p-2 hover:bg-muted cursor-pointer transition-colors"
                    >
                      <Checkbox
                        checked={selectedRepos.has(repo.id)}
                        onCheckedChange={() => toggleRepo(repo.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm truncate">
                            {repo.name}
                          </span>
                          {repo.private && (
                            <Badge variant="outline" className="text-xs">
                              Private
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {repo.language && (
                            <span className="flex items-center gap-1">
                              <span className="h-2 w-2 rounded-full bg-primary" />
                              {repo.language}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3" />
                            {repo.stargazers_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <GitBranch className="h-3 w-3" />
                            {repo.full_name.split("/")[0]}
                          </span>
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </ScrollArea>

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => mutate("/api/github/repos")}
              >
                <RefreshCw className="mr-2 h-3 w-3" />
                Refresh
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || !hasChanges()}
                size="sm"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Selection"
                )}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
