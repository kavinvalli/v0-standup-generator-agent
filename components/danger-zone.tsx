"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Github, Loader2, Unlink } from "lucide-react"

interface DangerZoneProps {
  isGitHubConnected: boolean
  githubUsername?: string
}

export function DangerZone({ isGitHubConnected, githubUsername }: DangerZoneProps) {
  const router = useRouter()
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const handleDisconnectGitHub = async () => {
    setIsDisconnecting(true)
    try {
      await fetch("/api/github/disconnect", { method: "POST" })
      router.refresh()
    } catch (error) {
      console.error("Failed to disconnect GitHub:", error)
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
        <CardDescription>
          Irreversible actions for your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isGitHubConnected && (
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
              <Github className="h-5 w-5" />
              <div>
                <p className="font-medium text-sm">Disconnect GitHub</p>
                <p className="text-xs text-muted-foreground">
                  Connected as @{githubUsername}
                </p>
              </div>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Unlink className="mr-2 h-3 w-3" />
                  Disconnect
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Disconnect GitHub?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove your GitHub connection and all tracked repositories.
                    You can reconnect at any time.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDisconnectGitHub}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    disabled={isDisconnecting}
                  >
                    {isDisconnecting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Disconnect
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}

        {!isGitHubConnected && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No connected accounts to manage
          </p>
        )}
      </CardContent>
    </Card>
  )
}
