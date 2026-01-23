"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible"
import { format } from "date-fns"
import { ChevronDown, Copy, Check, Clock } from "lucide-react"

interface Standup {
  id: string
  yesterday: string
  today: string
  blockers: string
  format: string
  created_at: string
}

interface StandupHistoryItemProps {
  standup: Standup
}

export function StandupHistoryItem({ standup }: StandupHistoryItemProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const getFormattedStandup = () => {
    const { yesterday, today, blockers } = standup
    
    if (standup.format === "markdown") {
      return `## Daily Standup

### Yesterday
${yesterday || "_No updates_"}

### Today
${today || "_No plans yet_"}

### Blockers
${blockers || "_No blockers_"}`
    }
    
    if (standup.format === "slack") {
      return `*Daily Standup*

*Yesterday:*
${yesterday || "_No updates_"}

*Today:*
${today || "_No plans yet_"}

*Blockers:*
${blockers || "_No blockers_"}`
    }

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

  // Get first line of yesterday as preview
  const preview = standup.yesterday?.split("\n")[0] || "No summary"

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CardHeader className="py-3">
          <div className="flex items-center justify-between">
            <CollapsibleTrigger className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <ChevronDown 
                className={`h-4 w-4 text-muted-foreground transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`} 
              />
              <div className="text-left">
                <p className="text-sm font-medium truncate max-w-md">
                  {preview}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(standup.created_at), "h:mm a")}
                  </span>
                  <Badge variant="outline" className="text-xs capitalize">
                    {standup.format}
                  </Badge>
                </div>
              </div>
            </CollapsibleTrigger>
            <Button variant="ghost" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-4">
            <div className="rounded-lg border bg-muted/50 p-4">
              <pre className="text-sm whitespace-pre-wrap font-mono text-muted-foreground">
                {getFormattedStandup()}
              </pre>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
