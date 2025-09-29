"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getDistributorContractReadOnly } from "@/lib/web3"

interface StatsData {
  totalClaimed: string
  totalBNB: string
  isLoading: boolean
  error: string | null
}

export default function BasicStats() {
  const [stats, setStats] = useState<StatsData>({
    totalClaimed: "0",
    totalBNB: "0",
    isLoading: true,
    error: null,
  })

  const fetchStats = async () => {
    try {
      console.log("[v0] Fetching basic stats...")
      setStats((prev) => ({ ...prev, isLoading: true, error: null }))

      const contract = await getDistributorContractReadOnly()
      if (!contract) {
        throw new Error("Contract not available")
      }

      const [totalClaimedTokens, totalDonatedBNB] = await contract.getTotals()

      // Convert from wei to readable format
      const claimedTokens = (Number(totalClaimedTokens) / 1e18).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      })

      const bnbAmount = (Number(totalDonatedBNB) / 1e18).toFixed(4)

      setStats({
        totalClaimed: claimedTokens,
        totalBNB: bnbAmount,
        isLoading: false,
        error: null,
      })

      console.log("[v0] Stats fetched successfully:", { claimedTokens, bnbAmount })
    } catch (error: any) {
      console.error("[v0] Failed to fetch stats:", error)
      setStats((prev) => ({
        ...prev,
        isLoading: false,
        error: error.message || "Failed to load stats",
      }))
    }
  }

  useEffect(() => {
    fetchStats()

    // Refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000)

    // Listen for custom refresh events
    const handleRefresh = () => {
      console.log("[v0] Received refresh event")
      setTimeout(fetchStats, 2000) // Small delay to allow blockchain to update
    }

    if (typeof window !== "undefined") {
      window.addEventListener("refreshStats", handleRefresh)
    }

    return () => {
      clearInterval(interval)
      if (typeof window !== "undefined") {
        window.removeEventListener("refreshStats", handleRefresh)
      }
    }
  }, [])

  if (stats.error) {
    return (
      <section className="space-y-4 w-full">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-black gradient-text neon-glow">
            Live Giveaway Statistics
          </h2>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-red-500">Error</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
          <Card className="glass-card border-2 border-red-500/30">
            <CardContent className="p-6 text-center">
              <div className="text-red-500 mb-2">⚠️</div>
              <div className="text-sm text-muted-foreground">Unable to load stats</div>
              <Button
                onClick={fetchStats}
                variant="outline"
                size="sm"
                className="mt-2 bg-transparent"
                disabled={stats.isLoading}
              >
                Retry
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 border-red-500/30">
            <CardContent className="p-6 text-center">
              <div className="text-red-500 mb-2">⚠️</div>
              <div className="text-sm text-muted-foreground">Connection failed</div>
              <Button
                onClick={fetchStats}
                variant="outline"
                size="sm"
                className="mt-2 bg-transparent"
                disabled={stats.isLoading}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-4 w-full">
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-black gradient-text neon-glow">
          Live Giveaway Statistics
        </h2>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm text-green-500">LIVE</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <Card className="glass-card border-2 border-primary/30 neon-border crypto-glow">
          <CardContent className="p-6 text-center">
            {stats.isLoading ? (
              <div className="space-y-2">
                <div className="w-16 h-8 bg-muted animate-pulse rounded mx-auto"></div>
                <div className="w-24 h-4 bg-muted animate-pulse rounded mx-auto"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-primary gradient-text mb-2">
                  {stats.totalClaimed}
                </div>
                <div className="text-sm text-muted-foreground font-semibold">ZUCKA Tokens Claimed</div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card border-2 border-secondary/30 neon-border crypto-glow">
          <CardContent className="p-6 text-center">
            {stats.isLoading ? (
              <div className="space-y-2">
                <div className="w-16 h-8 bg-muted animate-pulse rounded mx-auto"></div>
                <div className="w-24 h-4 bg-muted animate-pulse rounded mx-auto"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-secondary gradient-text mb-2">
                  {stats.totalBNB}
                </div>
                <div className="text-sm text-muted-foreground font-semibold">BNB Collected</div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <Button
          onClick={fetchStats}
          variant="outline"
          size="sm"
          disabled={stats.isLoading}
          className="border-primary/30 hover:border-primary/60 bg-transparent"
        >
          {stats.isLoading ? "Refreshing..." : "Refresh Stats"}
        </Button>
      </div>
    </section>
  )
}
