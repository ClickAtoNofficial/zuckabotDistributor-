"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RefreshCw, Wifi, WifiOff } from "lucide-react"
import { getRealTimeStatsManager, type StatsData, type EventListener } from "@/lib/real-time-stats"

interface RealTimeStatsProps {
  showTelegramButton?: boolean
}

export function RealTimeStats({ showTelegramButton = false }: RealTimeStatsProps) {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState({
    isConnected: false,
    hasWebSocket: false,
    hasHttp: false,
    reconnectAttempts: 0,
  })
  const [lastUpdateTime, setLastUpdateTime] = useState<string>("")
  const [isManualRefreshing, setIsManualRefreshing] = useState(false)
  const [recentEvents, setRecentEvents] = useState<any[]>([])

  const statsManager = getRealTimeStatsManager()

  const handleStatsUpdate: EventListener = useCallback((event: string, data: any) => {
    console.log(`[v0] 📊 Received ${event}:`, data)

    if (event === "statsUpdated") {
      setStats(data)
      setError(null)
      setLastUpdateTime(new Date().toLocaleTimeString())
      setIsLoading(false)

      // Dispatch custom event for other components
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("statsUpdated", { detail: data }))
      }
    } else if (event === "contractEvent") {
      setRecentEvents((prev) => [data, ...prev.slice(0, 4)]) // Keep last 5 events
    }
  }, [])

  useEffect(() => {
    console.log("[v0] 🚀 Setting up real-time stats component...")

    // Add listener
    statsManager.addListener(handleStatsUpdate)

    // Get initial stats
    const initialStats = statsManager.getCurrentStats()
    if (initialStats) {
      setStats(initialStats)
      setIsLoading(false)
      setLastUpdateTime(new Date().toLocaleTimeString())
    } else {
      // Fetch fresh stats
      statsManager
        .refreshStats()
        .then((freshStats) => {
          if (freshStats) {
            setStats(freshStats)
            setIsLoading(false)
            setLastUpdateTime(new Date().toLocaleTimeString())
          }
        })
        .catch((err) => {
          console.error("[v0] ❌ Failed to fetch initial stats:", err)
          setError(err.message)
          setIsLoading(false)
        })
    }

    // Update connection status periodically
    const statusInterval = setInterval(() => {
      setConnectionStatus(statsManager.getConnectionStatus())
    }, 2000)

    // Listen for browser events (for compatibility)
    const handleBrowserEvent = (event: CustomEvent) => {
      if (event.detail) {
        setStats(event.detail)
        setLastUpdateTime(new Date().toLocaleTimeString())
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("realTimeStatsUpdate", handleBrowserEvent as EventListener)
    }

    return () => {
      statsManager.removeListener(handleStatsUpdate)
      clearInterval(statusInterval)
      if (typeof window !== "undefined") {
        window.removeEventListener("realTimeStatsUpdate", handleBrowserEvent as EventListener)
      }
    }
  }, [handleStatsUpdate, statsManager])

  const handleManualRefresh = async () => {
    console.log("[v0] 👆 Manual refresh triggered")
    setIsManualRefreshing(true)

    try {
      const freshStats = await statsManager.refreshStats()
      if (freshStats) {
        setStats(freshStats)
        setError(null)
        setLastUpdateTime(new Date().toLocaleTimeString())
      }
    } catch (err: any) {
      console.error("[v0] ❌ Manual refresh failed:", err)
      setError(err.message)
    } finally {
      setIsManualRefreshing(false)
    }
  }

  if (isLoading && !stats) {
    return (
      <div className="space-y-4 w-full min-h-[280px] sm:min-h-[240px]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full min-h-[160px] sm:min-h-[140px]">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="glass-card animate-pulse h-[160px] sm:h-[140px]">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span>Connecting to blockchain...</span>
          </div>
        </div>
      </div>
    )
  }

  if (error && !stats) {
    return (
      <div className="space-y-4 w-full min-h-[280px] sm:min-h-[240px]">
        <Card className="glass-card border-destructive/50 h-[160px] sm:h-[140px]">
          <CardContent className="p-6 text-center flex flex-col justify-center h-full">
            <p className="text-destructive mb-2">Failed to connect to blockchain</p>
            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
              {error.length > 100 ? `${error.substring(0, 100)}...` : error}
            </p>
            <Button onClick={handleManualRefresh} disabled={isManualRefreshing} size="sm">
              {isManualRefreshing ? "Retrying..." : "Retry Connection"}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="space-y-4 w-full min-h-[280px] sm:min-h-[240px]">
        <Card className="glass-card h-[160px] sm:h-[140px]">
          <CardContent className="p-6 text-center flex items-center justify-center h-full">
            <p className="text-muted-foreground">No statistics available</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const statsCards = [
    {
      title: `${stats.totalPool.toLocaleString()} ZUCKA`,
      value: `${stats.percentageClaimed}% of total pool`,
      subtitle: "Pre-Launch Giveaway Pool",
      icon: "🎯",
      color: "text-green-600",
      bgColor: "border-green-500/30",
    },
    {
      title: "Total Claims",
      value: stats.currentClaims.toLocaleString(),
      subtitle: `${stats.remainingClaims.toLocaleString()} remaining`,
      icon: "👥",
      color: "text-green-600",
      bgColor: "border-green-500/30",
    },
    {
      title: "Individual Reward",
      value: `${stats.individualReward.toLocaleString()} ZUCKA`,
      subtitle: `Fee: ${stats.requiredClaimBNB.toFixed(6)} BNB`,
      icon: "💎",
      color: "text-green-600",
      bgColor: "border-green-500/30",
    },
    {
      title: "Claimed Tokens",
      value: `${stats.claimedTokens.toLocaleString()} ZUCKA`,
      subtitle: `${stats.remainingTokens.toLocaleString()} remaining`,
      icon: "💰",
      color: "text-green-600",
      bgColor: "border-green-500/30",
    },
  ]

  return (
    <div className="space-y-4 w-full min-h-[280px] sm:min-h-[240px]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full min-h-[160px] sm:min-h-[140px]">
        {statsCards.map((stat, index) => (
          <Card
            key={index}
            className={`glass-card ${stat.bgColor} hover:scale-105 transition-transform h-[160px] sm:h-[140px] flex flex-col`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 pt-3 flex-shrink-0">
              <CardTitle className="text-xs sm:text-sm font-bold text-muted-foreground truncate">
                {stat.title}
              </CardTitle>
              <span className="text-lg">{stat.icon}</span>
            </CardHeader>
            <CardContent className="px-3 pb-3 flex-1 flex flex-col justify-center">
              <div className={`text-lg sm:text-xl lg:text-2xl xl:text-3xl font-black ${stat.color} mb-1 truncate`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{stat.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-muted-foreground min-h-[60px] sm:min-h-[24px] p-2 sm:p-0">
        <div className="flex flex-wrap items-center gap-2">
          <span>⚡</span>
          <span className="whitespace-nowrap">Real-time blockchain data</span>

          {/* Connection status badge */}
          <Badge
            variant={connectionStatus.isConnected ? "default" : "secondary"}
            className="text-xs whitespace-nowrap flex items-center gap-1"
          >
            {connectionStatus.isConnected ? (
              <>
                <Wifi className="h-3 w-3" />
                <span>🟢 LIVE</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                <span>🟡 HTTP</span>
              </>
            )}
          </Badge>

          {/* Source badge */}
          <Badge variant="outline" className="text-xs whitespace-nowrap">
            {stats.source === "websocket" ? "🔄 WebSocket" : "📡 Polling"}
          </Badge>

          {/* Recent events indicator */}
          {recentEvents.length > 0 && (
            <Badge variant="default" className="text-xs whitespace-nowrap animate-pulse">
              🎯 {recentEvents.length} Recent
            </Badge>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={handleManualRefresh}
            disabled={isManualRefreshing}
            className="h-6 px-2 text-xs hover:bg-primary/10 whitespace-nowrap"
          >
            <RefreshCw className={`h-3 w-3 ${isManualRefreshing ? "animate-spin" : ""}`} />
            <span className="ml-1 hidden sm:inline">Refresh</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1 text-xs">
          <span>🕒</span>
          <span className="whitespace-nowrap">
            Last: {lastUpdateTime || new Date(stats.lastUpdated).toLocaleTimeString()}
          </span>
          {connectionStatus.reconnectAttempts > 0 && (
            <span className="ml-2 text-xs opacity-75 whitespace-nowrap">
              (Reconnect: {connectionStatus.reconnectAttempts})
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
