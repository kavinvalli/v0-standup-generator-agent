"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Github, Check, Loader2, ExternalLink } from "lucide-react"

interface GitHubConnectProps {
  isConnected: boolean
  username?: string
}

export function GitHubConnect({ isConnected, username }: GitHubConnectProps) {
  const [isConnecting, setIsConnecting] = useState(false)

  const handleConnect = async () => {
    setIsConnecting(true)
    // Redirect to GitHub OAuth
    window.location.href = "/api/github/auth"
  }

  if (isConnected && username) {
    return (
      <Card className="border-success/50 bg-success/5">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/10">
                <Github className="h-5 w-5 text-success" />
              </div>
              <div>
                <CardTitle className="text-base">GitHub Connected</CardTitle>
                <CardDescription className="text-success">
                  Signed in as @{username}
                </CardDescription>
              </div>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-success">
              <Check className="h-4 w-4 text-success-foreground" />
            </div>
          </div>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Github className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-base">Connect GitHub</CardTitle>
            <CardDescription>
              Connect your GitHub account to fetch commits and pull requests
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <Button 
          onClick={handleConnect} 
          disabled={isConnecting}
          className="w-full"
        >
          {isConnecting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <Github className="mr-2 h-4 w-4" />
              Connect with GitHub
              <ExternalLink className="ml-2 h-3 w-3" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
