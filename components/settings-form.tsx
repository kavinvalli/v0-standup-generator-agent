"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Save } from "lucide-react"

interface SettingsFormProps {
  preferences: {
    default_format: string
    default_time_range: string
  }
}

export function SettingsForm({ preferences }: SettingsFormProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [format, setFormat] = useState(preferences.default_format || "plain")
  const [timeRange, setTimeRange] = useState(preferences.default_time_range || "24h")

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await fetch("/api/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          default_format: format,
          default_time_range: timeRange,
        }),
      })
    } catch (error) {
      console.error("Failed to save preferences:", error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Preferences</CardTitle>
        <CardDescription>
          Set your default standup generation options
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="default-format">Default Output Format</Label>
          <Select value={format} onValueChange={setFormat}>
            <SelectTrigger id="default-format">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="plain">Plain Text</SelectItem>
              <SelectItem value="markdown">Markdown</SelectItem>
              <SelectItem value="slack">Slack</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            The format used when generating new standups
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="default-time-range">Default Time Range</Label>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger id="default-time-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 hours</SelectItem>
              <SelectItem value="48h">Last 48 hours</SelectItem>
              <SelectItem value="week">Last week</SelectItem>
              <SelectItem value="last_standup">Since last standup</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            How far back to look for GitHub activity
          </p>
        </div>

        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Preferences
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
