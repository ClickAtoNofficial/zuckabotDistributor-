"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RefreshCw, TrendingUp, Users, DollarSign } from "lucide-react"

interface ContractStatsProps {
  totalDistributed: string
  totalClaimants: number
  bnbPrice: string
  isLoading?: boolean
}

export function ContractStats({ totalDistributed, totalClaimants, bnbPrice, isLoading = false }: ContractStatsProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<string>("")

  useEffect(() => {
    const handleStatsUpdate = (event: CustomEvent) => {
      console.log(`[v0] Contract stats received update event:`, event.detail)
      setLastUpdate(new Date().toLocaleTimeString())
    }

    const handleClaimEvent = () => {
      console.log(`[v0] Contract stats detected claim event`)
      setLastUpdate(new Date().toLocaleTimeString())
    }

    if (typeof window !== "undefined") {
      window.addEventListener("statsUpdated", handleStatsUpdate as EventListener)
      window.addEventListener("forceStatsRefresh", handleClaimEvent as EventListener)
      window.addEventListener("claimFinalized", handleClaimEvent as EventListener)
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("statsUpdated", handleStatsUpdate as EventListener)
        window.removeEventListener("forceStatsRefresh", handleClaimEvent as EventListener)
        window.removeEventListener("claimFinalized", handleClaimEvent as EventListener)
      }
    }
  }, [])

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true)
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("forceStatsRefresh", {
          detail: { type: "manual-contract-stats", timestamp: Date.now() },
        }),
      )
    }

    setTimeout(() => {
      setIsRefreshing(false)
    }, 2000)
  }, [])

  const stats = [
    {
      title: "Total ZUCKA Distributed",
      value: isLoading ? "Loading..." : `${totalDistributed} ZUCKA`,
      icon: DollarSign,
      color: "text-chart-1",
      bgColor: "border-green-500/30",
      description: "Tokens successfully claimed by users",
    },
    {
      title: "Total Claimants",
      value: isLoading ? "Loading..." : totalClaimants.toLocaleString(),
      icon: Users,
      color: "text-chart-2",
      bgColor: "border-blue-500/30",
      description: "Unique wallets that have claimed tokens",
    },
    {
      title: "BNB Price (Chainlink)",
      value: isLoading ? "Loading..." : `$${bnbPrice}`,
      icon: TrendingUp,
      color: "text-chart-4",
      bgColor: "border-orange-500/30",
      description: "Real-time BNB price from Chainlink oracle",
    },
  ]

  return (
    <div className="space-y-4 w-full">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-foreground">Contract Statistics</h3>
        <div className="flex items-center gap-2">
          {lastUpdate && <span className="text-xs text-muted-foreground">Updated: {lastUpdate}</span>}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleManualRefresh}
            disabled={isRefreshing || isLoading}
            className="h-8 px-3 text-xs hover:bg-primary/10"
          >
            <RefreshCw className={`h-3 w-3 mr-1 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
        {stats.map((stat, index) => (
          <Card
            key={index}
            className={`hover:shadow-md transition-all duration-300 min-w-0 glass-card crypto-glow ${stat.bgColor} hover:scale-105`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 pt-3">
              <CardTitle className="text-xs sm:text-sm font-bold text-muted-foreground truncate">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <div className={`text-lg sm:text-xl lg:text-2xl font-black truncate ${stat.color} mb-1`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground leading-tight">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span>Real-time contract data</span>
        </div>
        <span>•</span>
        <span>Auto-updates on claims</span>
        {isRefreshing && (
          <>
            <span>•</span>
            <span className="text-primary">Refreshing...</span>
          </>
        )}
      </div>
    </div>
  )
}
