"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"

interface LiveStatsData {
  totalPool: number
  claimedTokens: number
  currentClaims: number
  individualReward: number
  isActive: boolean
  remainingTokens: number
  remainingClaims?: number
  bnbCollected?: number
  bnbPrice: string
  requiredClaimBNB?: string
  percentageClaimed: string
  lastUpdated: string
  contractStatus?: string
  updateFrequency?: string
}

interface LiveStatsProps {
  autoRefresh?: boolean
  refreshInterval?: number
  showTelegramButton?: boolean
}

export function LiveStats({ autoRefresh = true, refreshInterval = 10000, showTelegramButton = false }: LiveStatsProps) {
  const [stats, setStats] = useState<LiveStatsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastFetch, setLastFetch] = useState<string>("")
  const [isManualRefreshing, setIsManualRefreshing] = useState(false)
  const [debugInfo, setDebugInfo] = useState<string>("")
  const [refreshAttempts, setRefreshAttempts] = useState(0)
  const [lastClaimCount, setLastClaimCount] = useState<number>(0)
  const [webhookUpdateDetected, setWebhookUpdateDetected] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefreshTime, setLastRefreshTime] = useState<number>(0)

  const fetchStats = useCallback(
    async (isManual = false, source = "auto") => {
      const now = Date.now()
      if (isRefreshing && !isManual) {
        console.log(`[v0] Refresh already in progress, skipping ${source}`)
        return
      }

      if (now - lastRefreshTime < 1000 && !isManual && !source.includes("finalized")) {
        console.log(`[v0] Rate limiting refresh from ${source} (${now - lastRefreshTime}ms ago)`)
        return
      }

      setIsRefreshing(true)
      setLastRefreshTime(now)

      try {
        console.log(`[v0] Fetching stats from API (source: ${source})...`)
        setDebugInfo(`Fetching... (${source})`)

        if (isManual) {
          setIsManualRefreshing(true)
        }

        const fetchTime = new Date().toLocaleTimeString()
        const cacheBuster = `t=${Date.now()}&r=${Math.random()}&source=${source}&attempt=${refreshAttempts + 1}`
        const forceParam =
          isManual || source.includes("finalized") || source.includes("initiated") || source.includes("webhook")
            ? "&force=true"
            : ""
        const initiatedParam = source.includes("initiated") ? "&initiated=true" : ""
        const verifyParam = source.includes("finalized") ? "&verify=true" : ""

        const statsResponse = await fetch(`/api/stats?${cacheBuster}${forceParam}${initiatedParam}${verifyParam}`, {
          method: "GET",
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            "X-Refresh-Source": source,
            "X-Refresh-Attempt": (refreshAttempts + 1).toString(),
            "X-Timestamp": now.toString(),
          },
        })

        console.log(`[v0] Stats API response status (${source}):`, statsResponse.status)

        const responseText = await statsResponse.text()
        console.log(`[v0] Raw response (first 200 chars):`, responseText.substring(0, 200))

        if (responseText.trim().startsWith("<!DOCTYPE html>") || responseText.includes("<html>")) {
          console.error(`[v0] Received HTML error page instead of JSON`)
          throw new Error(`Server returned HTML error page (Status: ${statsResponse.status})`)
        }

        if (!statsResponse.ok) {
          console.error(`[v0] Stats API error response (${source}):`, responseText)
          throw new Error(`HTTP ${statsResponse.status}: ${responseText.substring(0, 100)}`)
        }

        let data
        try {
          data = JSON.parse(responseText)
        } catch (parseError) {
          console.error(`[v0] Failed to parse JSON response:`, parseError)
          throw new Error(`Invalid JSON response: ${responseText.substring(0, 100)}`)
        }

        console.log(`[v0] Stats API response data (${source}):`, data)

        if ((data.success && data.stats) || (data.fallbackMode && data.stats)) {
          const previousClaims = stats?.currentClaims || lastClaimCount
          const newClaims = data.stats.currentClaims || 0

          console.log(`[v0] Claims comparison - Previous: ${previousClaims}, New: ${newClaims}`)

          if (newClaims !== previousClaims) {
            console.log(`[v0] ✅ Claims updated! ${previousClaims} → ${newClaims} (Source: ${source})`)
            setDebugInfo(`✅ Updated! Claims: ${previousClaims} → ${newClaims}`)
            setLastClaimCount(newClaims)

            if (source.includes("webhook")) {
              setWebhookUpdateDetected(true)
              setTimeout(() => setWebhookUpdateDetected(false), 8000)
            }

            if (source.includes("finalized")) {
              console.log(`[v0] 🎯 Finalized claim detected, scheduling comprehensive verification refreshes`)
              const verificationDelays = [3000, 8000, 15000, 30000, 60000]
              verificationDelays.forEach((delay, index) => {
                setTimeout(() => {
                  if (!isRefreshing) {
                    fetchStats(false, `${source}-verify-${index + 1}-${delay}ms`)
                  }
                }, delay)
              })
            } else if (source.includes("initiated")) {
              console.log(`[v0] 🎯 Initiated claim detected, scheduling follow-up verification`)
              setTimeout(() => fetchStats(false, `${source}-verify-10s`), 10000)
              setTimeout(() => fetchStats(false, `${source}-verify-30s`), 30000)
            }
          } else {
            console.log(`[v0] ⚠️ Claims unchanged: ${newClaims} (Source: ${source})`)
            setDebugInfo(`⚠️ No change detected (Claims: ${newClaims})`)
          }

          setStats(data.stats)
          setError(null)
          setLastFetch(fetchTime)
          setRefreshAttempts((prev) => prev + 1)

          if (data.fallbackMode) {
            setDebugInfo(`⚠️ Using fallback data - ${data.message}`)
          }
        } else {
          console.error(`[v0] Invalid response structure (${source}):`, data)
          throw new Error(data.message || "No stats data in response")
        }
      } catch (err: any) {
        console.error(`[v0] Stats fetch error (${source}):`, err)
        setError(err.message)
        setDebugInfo(`❌ Error: ${err.message}`)
        setRefreshAttempts((prev) => prev + 1)

        if (!stats) {
          const fallbackStats: LiveStatsData = {
            totalPool: 200_000_000,
            claimedTokens: 0,
            currentClaims: 0,
            individualReward: 1500,
            isActive: true,
            remainingTokens: 200_000_000,
            remainingClaims: 133333,
            bnbCollected: 0,
            bnbPrice: "600",
            requiredClaimBNB: "0.001",
            percentageClaimed: "0.0000",
            lastUpdated: new Date().toISOString(),
            contractStatus: "ERROR - Connection Failed",
            updateFrequency: "FALLBACK",
          }
          setStats(fallbackStats)
          setDebugInfo(`🔄 Using emergency fallback data`)
        }
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
        if (isManual) {
          setIsManualRefreshing(false)
        }
      }
    },
    [stats, refreshAttempts, lastClaimCount, isRefreshing, lastRefreshTime],
  )

  useEffect(() => {
    console.log("[v0] Using polling-based updates instead of SSE")
    setDebugInfo("🔄 Polling mode active")
  }, [])

  useEffect(() => {
    const handleClaimEvent = (event: any) => {
      const eventType = event.type
      const eventDetail = event.detail || {}

      console.log(`[v0] 🎯 Received ${eventType} event:`, eventDetail)
      setDebugInfo(`🎯 ${eventType} detected`)

      fetchStats(false, `${eventType}-immediate`)

      if (eventType === "claimFinalized") {
        const delays = [2000, 5000, 10000, 20000, 30000, 60000, 120000]
        delays.forEach((delay, index) => {
          setTimeout(() => {
            console.log(`[v0] 🔄 Finalized claim refresh ${index + 1} for ${eventType} (${delay}ms)`)
            fetchStats(false, `${eventType}-delayed-${index + 1}-${delay}ms`)
          }, delay)
        })
      } else if (eventType === "claimInitiated") {
        const delays = [3000, 10000, 30000]
        delays.forEach((delay, index) => {
          setTimeout(() => {
            console.log(`[v0] 🔄 Initiated claim refresh ${index + 1} for ${eventType} (${delay}ms)`)
            fetchStats(false, `${eventType}-delayed-${index + 1}-${delay}ms`)
          }, delay)
        })
      } else {
        const delays = [5000, 15000, 30000]
        delays.forEach((delay, index) => {
          setTimeout(() => {
            console.log(`[v0] 🔄 Standard refresh ${index + 1} for ${eventType} (${delay}ms)`)
            fetchStats(false, `${eventType}-delayed-${index + 1}-${delay}ms`)
          }, delay)
        })
      }
    }

    if (typeof window !== "undefined") {
      const eventTypes = ["claimInitiated", "claimFinalized", "forceStatsRefresh", "countdownComplete"]

      eventTypes.forEach((eventType) => {
        window.addEventListener(eventType, handleClaimEvent)
        console.log(`[v0] 👂 Listening for ${eventType} events`)
      })

      return () => {
        eventTypes.forEach((eventType) => {
          window.removeEventListener(eventType, handleClaimEvent)
        })
      }
    }
  }, [fetchStats])

  useEffect(() => {
    fetchStats(false, "initial-load")

    let interval: NodeJS.Timeout | null = null
    if (autoRefresh) {
      const actualRefreshInterval = Math.min(refreshInterval, 8000)
      interval = setInterval(() => fetchStats(false, "auto-refresh"), actualRefreshInterval)
      console.log(`[v0] 🔄 Auto-refresh enabled every ${actualRefreshInterval}ms`)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [autoRefresh, refreshInterval, fetchStats])

  useEffect(() => {
    let pollInterval: NodeJS.Timeout | null = null

    const startPolling = () => {
      pollInterval = setInterval(async () => {
        try {
          const response = await fetch("/api/stats/check-update", {
            method: "GET",
            headers: { "Cache-Control": "no-cache" },
          })

          if (response.ok) {
            const data = await response.json()
            if (data.hasUpdate) {
              console.log("[v0] 🎯 Webhook update detected, refreshing stats immediately")
              fetchStats(false, "webhook-triggered")
              setTimeout(() => fetchStats(false, "webhook-verify-5s"), 5000)
              setTimeout(() => fetchStats(false, "webhook-verify-15s"), 15000)
            }
          }
        } catch (error) {
          console.log("[v0] Webhook check failed:", error)
        }
      }, 2000)
    }

    startPolling()

    return () => {
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [fetchStats])

  const handleManualRefresh = () => {
    console.log("[v0] 👆 Manual refresh triggered")
    fetchStats(true, "manual-refresh")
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
        <div className="h-[40px] sm:h-[24px] bg-muted/20 rounded animate-pulse"></div>
      </div>
    )
  }

  if (error && !stats) {
    return (
      <div className="space-y-4 w-full min-h-[280px] sm:min-h-[240px]">
        <Card className="glass-card border-destructive/50 h-[160px] sm:h-[140px]">
          <CardContent className="p-6 text-center flex flex-col justify-center h-full">
            <p className="text-destructive mb-2">Failed to load statistics</p>
            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
              {error.length > 100 ? `${error.substring(0, 100)}...` : error}
            </p>
            <Button onClick={handleManualRefresh} disabled={isManualRefreshing} size="sm">
              {isManualRefreshing ? "Retrying..." : "Retry"}
            </Button>
          </CardContent>
        </Card>
        <div className="h-[40px] sm:h-[24px]"></div>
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
        <div className="h-[40px] sm:h-[24px]"></div>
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
      subtitle: `${stats.remainingClaims?.toLocaleString() || "N/A"} remaining`,
      icon: "👥",
      color: "text-green-600",
      bgColor: "border-green-500/30",
    },
    {
      title: "Individual Reward",
      value: `${stats.individualReward.toLocaleString()} ZUCKA`,
      subtitle: `Fee: ${stats.requiredClaimBNB || "~$0.25"} BNB`,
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
          <span>📡</span>
          <span className="whitespace-nowrap">Live data from smart contract</span>
          <Badge
            variant={
              stats.contractStatus === "LIVE"
                ? "default"
                : stats.contractStatus?.includes("ERROR")
                  ? "destructive"
                  : "secondary"
            }
            className="text-xs whitespace-nowrap"
          >
            {stats.contractStatus === "LIVE"
              ? "🟢 LIVE"
              : stats.contractStatus?.includes("ERROR")
                ? "🔴 ERROR"
                : "🟡 FALLBACK"}
          </Badge>
          <Badge variant="default" className="text-xs whitespace-nowrap">
            {webhookUpdateDetected ? "🎯 WEBHOOK" : "🔄 POLLING"}
          </Badge>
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
            Last: {lastFetch || new Date(stats.lastUpdated).toLocaleTimeString()}
          </span>
          {isLoading && <span className="animate-pulse">🔄</span>}
          {debugInfo && (
            <span className="ml-2 text-xs opacity-75 whitespace-nowrap">
              ({debugInfo}) #{refreshAttempts}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
