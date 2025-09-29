"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface RecentClaim {
  type: "claim" | "giveaway"
  user: string
  userDisplay: string
  amount: number
  bnbPaid: number
  timestamp: number
  timeAgo: string
  txHash: string
  blockNumber: number
}

export function FomoHero() {
  const [recentClaims, setRecentClaims] = useState<RecentClaim[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)

  const fetchRecentClaims = async () => {
    try {
      const response = await fetch(`/api/recent-claims?t=${Date.now()}`, {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      })

      const data = await response.json()
      if (data.claims && data.claims.length > 0) {
        setRecentClaims(data.claims)
      }
    } catch (error) {
      console.error("[v0] Failed to fetch recent claims:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchRecentClaims()

    const interval = setInterval(fetchRecentClaims, 10000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (recentClaims.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % recentClaims.length)
      }, 4000)
      return () => clearInterval(interval)
    }
  }, [recentClaims.length])

  if (isLoading || recentClaims.length === 0) {
    return (
      <Card className="glass-card border-2 border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10">
        <CardContent className="p-4 text-center">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-3/4 mx-auto mb-2"></div>
            <div className="h-3 bg-muted rounded w-1/2 mx-auto"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const currentClaim = recentClaims[currentIndex]

  return (
    <Card className="glass-card border-2 border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10 animate-pulse-slow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-400 border-green-500/30">
                  {currentClaim.type === "claim" ? "🎁 CLAIM" : "💰 GIVEAWAY"}
                </Badge>
                <span className="text-sm font-bold text-green-400">{currentClaim.userDisplay}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Just received{" "}
                <span className="text-green-400 font-semibold">{currentClaim.amount.toLocaleString()} ZUCKA</span> •{" "}
                {currentClaim.timeAgo}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-black text-green-400">{currentClaim.amount.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">ZUCKA</div>
          </div>
        </div>

        {recentClaims.length > 1 && (
          <div className="flex justify-center mt-3 gap-1">
            {recentClaims.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-colors ${
                  index === currentIndex ? "bg-green-500" : "bg-muted"
                }`}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
