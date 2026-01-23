import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { Calendar, FileText } from "lucide-react"
import { StandupHistoryItem } from "@/components/standup-history-item"

interface Standup {
  id: string
  yesterday: string
  today: string
  blockers: string
  format: string
  created_at: string
}

export default async function HistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: standups } = await supabase
    .from("standups")
    .select("*")
    .eq("user_id", user?.id)
    .order("created_at", { ascending: false })
    .limit(50)

  const groupedStandups = (standups || []).reduce((acc: Record<string, Standup[]>, standup: Standup) => {
    const date = format(new Date(standup.created_at), "yyyy-MM-dd")
    if (!acc[date]) acc[date] = []
    acc[date].push(standup)
    return acc
  }, {} as Record<string, Standup[]>)

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Standup History</h1>
        <p className="text-muted-foreground">
          View and copy your past standup updates
        </p>
      </div>

      {Object.keys(groupedStandups).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <FileText className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-medium mb-1">No standups yet</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Generate your first standup from the dashboard and save it to see it here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedStandups).map(([date, dayStandups]) => (
            <div key={date}>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-medium">
                  {format(new Date(date), "EEEE, MMMM d, yyyy")}
                </h2>
                <Badge variant="secondary" className="text-xs">
                  {dayStandups.length} {dayStandups.length === 1 ? "standup" : "standups"}
                </Badge>
              </div>
              <div className="space-y-4">
                {dayStandups.map((standup: Standup) => (
                  <StandupHistoryItem key={standup.id} standup={standup} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
