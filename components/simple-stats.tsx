"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { fetchStats, refreshStats } from "@/lib/simple-stats"

interface StatsData {
  totalPool: number
  claimedTokens: number
  currentClaims: number
  individualReward: number
  isActive: boolean
  remainingTokens: number
  remainingClaims: number
  bnbCollected: number
  requiredClaimBNB: number
  percentageClaimed: number
  lastUpdated: string
  contractStatus: string
}

export default function SimpleStats() {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = async (forceRefresh = false) => {
    try {
      setError(null)
      if (forceRefresh) {
        setLoading(true)
      }

      const data = forceRefresh ? await refreshStats() : await fetchStats()

      if (data) {
        setStats(data)
        console.log("[v0] 📊 Stats updated in UI:", {
          currentClaims: data.currentClaims,
          claimedTokens: data.claimedTokens,
        })
      } else {
        setError("Failed to load stats")
      }
    } catch (err: any) {
      console.error("[v0] ❌ Stats loading error:", err)
      setError(err.message || "Failed to load stats")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    console.log("[v0] 🚀 SimpleStats component mounted")
    loadStats()

    // Set up polling interval
    const interval = setInterval(() => {
      console.log("[v0] 🔄 Auto-refreshing stats...")
      loadStats()
    }, 10000) // Refresh every 10 seconds

    // Listen for custom refresh events
    const handleRefresh = () => {
      console.log("[v0] 🔄 Manual refresh triggered")
      loadStats(true)
    }

    window.addEventListener("refreshStats", handleRefresh)

    return () => {
      clearInterval(interval)
      window.removeEventListener("refreshStats", handleRefresh)
    }
  }, [])

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 bg-white/20 rounded animate-pulse w-32" />
          <div className="h-4 bg-white/20 rounded animate-pulse w-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="bg-white/10 backdrop-blur-sm border-white/20">
              <CardHeader className="pb-2">
                <div className="h-4 bg-white/20 rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-white/20 rounded animate-pulse mb-2" />
                <div className="h-3 bg-white/20 rounded animate-pulse w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error && !stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="bg-red-500/20 text-red-400 border-red-500/30">
            🔴 Connection Error
          </Badge>
          <div className="text-xs text-white/60">Retrying...</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-red-500/10 backdrop-blur-sm border-red-500/20 col-span-full">
            <CardContent className="pt-6">
              <div className="text-center text-red-400">
                <p className="font-semibold">Blockchain Connection Error</p>
                <p className="text-sm mt-1">{error}</p>
                <button
                  onClick={() => loadStats(true)}
                  className="mt-3 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-sm transition-colors"
                >
                  Retry Connection
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="bg-gray-500/20 text-gray-400 border-gray-500/30">
            🔄 Loading...
          </Badge>
          <div className="text-xs text-white/60">Connecting...</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 col-span-full">
            <CardContent className="pt-6">
              <div className="text-center text-white/60">
                <p>Connecting to blockchain...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const formatNumber = (num: number) => {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + "B"
    if (num >= 1e6) return (num / 1e6).toFixed(2) + "M"
    if (num >= 1e3) return (num / 1e3).toFixed(2) + "K"
    return num.toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Status Badge */}
      <div className="flex items-center justify-between">
        <Badge
          variant={stats.isActive ? "default" : "secondary"}
          className={
            stats.isActive
              ? "bg-green-500/20 text-green-400 border-green-500/30"
              : "bg-gray-500/20 text-gray-400 border-gray-500/30"
          }
        >
          {stats.isActive ? "🟢 Giveaway Active" : "🔴 Giveaway Ended"}
        </Badge>
        <div className="text-xs text-white/60">Last updated: {new Date(stats.lastUpdated).toLocaleTimeString()}</div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Claims */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">Total Claims</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatNumber(stats.currentClaims)}</div>
            <p className="text-xs text-white/60 mt-1">{formatNumber(stats.remainingClaims)} remaining</p>
          </CardContent>
        </Card>

        {/* Tokens Distributed */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">ZUCKA Distributed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatNumber(stats.claimedTokens)}</div>
            <p className="text-xs text-white/60 mt-1">{formatNumber(stats.remainingTokens)} remaining</p>
          </CardContent>
        </Card>

        {/* BNB Collected */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">BNB Collected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats.bnbCollected.toFixed(4)}</div>
            <p className="text-xs text-white/60 mt-1">${(stats.bnbCollected * 600).toFixed(2)} USD est.</p>
          </CardContent>
        </Card>

        {/* Progress */}
        <Card className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats.percentageClaimed.toFixed(2)}%</div>
            <div className="w-full bg-white/20 rounded-full h-2 mt-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(stats.percentageClaimed, 100)}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">Giveaway Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Individual Reward:</span>
              <span className="text-white font-medium">{formatNumber(stats.individualReward)} ZUCKA</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Claim Fee:</span>
              <span className="text-white font-medium">{stats.requiredClaimBNB.toFixed(6)} BNB</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Total Pool:</span>
              <span className="text-white font-medium">{formatNumber(stats.totalPool)} ZUCKA</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-white/80">Contract Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Status:</span>
              <span className="text-green-400 font-medium">{stats.contractStatus}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Network:</span>
              <span className="text-white font-medium">BSC Mainnet</span>
            </div>
            <button
              onClick={() => loadStats(true)}
              disabled={loading}
              className="w-full mt-3 px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-lg text-sm transition-colors"
            >
              {loading ? "Refreshing..." : "Refresh Stats"}
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
