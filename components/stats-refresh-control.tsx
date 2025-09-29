"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { RefreshCw, Activity, Zap } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface StatsRefreshControlProps {
  className?: string
}

export function StatsRefreshControl({ className = "" }: StatsRefreshControlProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<string>("")
  const { toast } = useToast()

  const handleForceRefresh = useCallback(async () => {
    if (isRefreshing) return

    setIsRefreshing(true)
    const startTime = Date.now()

    try {
      console.log("[v0] Manual stats refresh initiated")

      // Trigger immediate stats refresh across all components
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("forceStatsRefresh", {
            detail: {
              type: "manual-global-refresh",
              timestamp: Date.now(),
              source: "refresh-control",
            },
          }),
        )
      }

      // Also fetch fresh stats directly to ensure immediate update
      const cacheBuster = `manual=true&t=${Date.now()}&r=${Math.random()}`
      const response = await fetch(`/api/stats?${cacheBuster}`, {
        method: "GET",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.stats) {
          console.log("[v0] Manual refresh successful:", {
            claims: data.stats.currentClaims,
            tokens: data.stats.claimedTokens,
          })

          // Broadcast the fresh stats
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("statsUpdated", { detail: data.stats }))
          }

          const refreshTime = Date.now() - startTime
          setLastRefresh(new Date().toLocaleTimeString())

          toast({
            title: "Stats Refreshed",
            description: `Updated in ${refreshTime}ms with latest blockchain data`,
          })
        }
      } else {
        throw new Error(`HTTP ${response.status}`)
      }
    } catch (error) {
      console.error("[v0] Manual refresh failed:", error)
      toast({
        title: "Refresh Failed",
        description: "Unable to fetch latest stats. Please try again.",
        variant: "destructive",
      })
    } finally {
      // Keep refreshing state for at least 1 second for visual feedback
      setTimeout(
        () => {
          setIsRefreshing(false)
        },
        Math.max(1000, Date.now() - startTime),
      )
    }
  }, [isRefreshing, toast])

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={handleForceRefresh}
        disabled={isRefreshing}
        className="bg-primary/10 border-primary/30 hover:bg-primary/20 text-primary hover:text-primary-foreground transition-all duration-200"
      >
        <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
        {isRefreshing ? "Refreshing..." : "Refresh Stats"}
      </Button>

      <div className="flex items-center gap-1">
        <Badge variant="outline" className="bg-green-500/10 border-green-500/30 text-green-600">
          <Activity className="h-3 w-3 mr-1" />
          Live
        </Badge>

        {lastRefresh && (
          <Badge variant="outline" className="bg-blue-500/10 border-blue-500/30 text-blue-600">
            <Zap className="h-3 w-3 mr-1" />
            {lastRefresh}
          </Badge>
        )}
      </div>
    </div>
  )
}
