"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface ReferralData {
  referralCode: string
  totalReferrals: number
  bonusTokens: number
  tier: "Bronze" | "Silver" | "Gold" | "Diamond"
  nextTierRequirement: number
}

export function ReferralTracker() {
  const [referralData, setReferralData] = useState<ReferralData | null>(null)
  const [userAddress, setUserAddress] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)

  const generateReferralCode = (address: string) => {
    return `ZUCKA${address.slice(2, 8).toUpperCase()}`
  }

  const calculateTier = (referrals: number): ReferralData["tier"] => {
    if (referrals >= 100) return "Diamond"
    if (referrals >= 50) return "Gold"
    if (referrals >= 20) return "Silver"
    return "Bronze"
  }

  const calculateBonusTokens = (referrals: number): number => {
    const tier = calculateTier(referrals)
    const baseBonus = referrals * 100 // 100 ZUCKA per referral
    const tierMultiplier = {
      Bronze: 1,
      Silver: 1.5,
      Gold: 2,
      Diamond: 3,
    }
    return Math.floor(baseBonus * tierMultiplier[tier])
  }

  const getNextTierRequirement = (currentReferrals: number): number => {
    if (currentReferrals >= 100) return 0
    if (currentReferrals >= 50) return 100 - currentReferrals
    if (currentReferrals >= 20) return 50 - currentReferrals
    return 20 - currentReferrals
  }

  const handleAddressSubmit = () => {
    if (!userAddress) return

    setIsLoading(true)

    // Simulate referral data (in real implementation, fetch from backend)
    setTimeout(() => {
      const mockReferrals = Math.floor(Math.random() * 150)
      const referralCode = generateReferralCode(userAddress)
      const tier = calculateTier(mockReferrals)
      const bonusTokens = calculateBonusTokens(mockReferrals)
      const nextTierRequirement = getNextTierRequirement(mockReferrals)

      setReferralData({
        referralCode,
        totalReferrals: mockReferrals,
        bonusTokens,
        tier,
        nextTierRequirement,
      })
      setIsLoading(false)
    }, 1000)
  }

  const tierColors = {
    Bronze: "text-amber-600 border-amber-600/50 bg-amber-500/20",
    Silver: "text-gray-400 border-gray-400/50 bg-gray-500/20",
    Gold: "text-yellow-400 border-yellow-400/50 bg-yellow-500/20",
    Diamond: "text-blue-400 border-blue-400/50 bg-blue-500/20",
  }

  const tierEmojis = {
    Bronze: "🥉",
    Silver: "🥈",
    Gold: "🥇",
    Diamond: "💎",
  }

  return (
    <div className="space-y-4">
      <Card className="glass-card border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🎯 Referral Bonus System
            <Badge className="bg-green-500/20 text-green-400 border-green-400/50">Post-Giveaway Rewards</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            While the smart contract gives fixed 1,500 ZUCKA rewards, we'll distribute bonus tokens to top referrers
            after the giveaway ends based on community growth contribution.
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Enter your wallet address..."
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleAddressSubmit} disabled={isLoading || !userAddress} className="crypto-glow">
              {isLoading ? "Loading..." : "Check Status"}
            </Button>
          </div>

          {referralData && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="glass-card border-secondary/30">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-black mb-2">{referralData.referralCode}</div>
                  <div className="text-sm font-semibold text-muted-foreground">Your Referral Code</div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 bg-transparent"
                    onClick={() =>
                      navigator.clipboard.writeText(`https://zuckabot.xyz?ref=${referralData.referralCode}`)
                    }
                  >
                    📋 Copy Link
                  </Button>
                </CardContent>
              </Card>

              <Card className={`glass-card ${tierColors[referralData.tier]}`}>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl mb-2">{tierEmojis[referralData.tier]}</div>
                  <div className="text-lg font-black">{referralData.tier} Tier</div>
                  <div className="text-sm opacity-75">
                    {referralData.nextTierRequirement > 0
                      ? `${referralData.nextTierRequirement} more for next tier`
                      : "Maximum tier reached!"}
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card border-chart-2/30">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-black text-chart-2 mb-1">{referralData.totalReferrals}</div>
                  <div className="text-sm font-semibold text-muted-foreground">Total Referrals</div>
                </CardContent>
              </Card>

              <Card className="glass-card border-chart-4/30">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-black text-chart-4 mb-1">
                    {referralData.bonusTokens.toLocaleString()}
                  </div>
                  <div className="text-sm font-semibold text-muted-foreground">Bonus ZUCKA Earned</div>
                  <div className="text-xs opacity-75">Distributed post-giveaway</div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card className="glass-card border-primary/20">
            <CardContent className="p-4">
              <div className="text-sm font-semibold mb-2">Tier Benefits:</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>🥉 Bronze: 1x bonus (100 ZUCKA/referral)</div>
                <div>🥈 Silver: 1.5x bonus (150 ZUCKA/referral)</div>
                <div>🥇 Gold: 2x bonus (200 ZUCKA/referral)</div>
                <div>💎 Diamond: 3x bonus (300 ZUCKA/referral)</div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  )
}
