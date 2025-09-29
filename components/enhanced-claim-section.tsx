"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { formatCountdownTime } from "@/lib/web3"
import { Wallet, Clock, CheckCircle, Coins, Zap, Timer, AlertCircle, Gift, ExternalLink } from "lucide-react"
import Link from "next/link"
import { StatsRefreshControl } from "@/components/stats-refresh-control"

interface EnhancedClaimSectionProps {
  userAddress: string | null
  hasClaimed: boolean
  pendingClaimTimestamp: number
  claimAmount: string
  claimFeeWei: string
  onInitiateClaim: () => Promise<void>
  onFinalizeClaim: () => Promise<void>
  secondsUntilFinalize: number
  isLoading: boolean
  isVerified?: boolean
  onVerificationComplete?: () => void
}

export function EnhancedClaimSection({
  userAddress,
  hasClaimed,
  pendingClaimTimestamp,
  claimAmount,
  claimFeeWei,
  onInitiateClaim,
  onFinalizeClaim,
  secondsUntilFinalize,
  isLoading,
  isVerified = false,
  onVerificationComplete,
}: EnhancedClaimSectionProps) {
  const { toast } = useToast()
  const [showGasFeeInfo, setShowGasFeeInfo] = useState(false)
  const [localVerified, setLocalVerified] = useState(false)
  const [localCountdown, setLocalCountdown] = useState(secondsUntilFinalize)
  const [claimState, setClaimState] = useState<"not-initiated" | "countdown" | "ready-to-finalize">("not-initiated")
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const isFinalizingRef = useRef(false)
  const isInitiatingRef = useRef(false)
  const lastUpdateRef = useRef<number>(0)

  const totalSeconds = useMemo(() => 10 * 60, [])
  const progress = useMemo(() => ((totalSeconds - localCountdown) / totalSeconds) * 100, [totalSeconds, localCountdown])

  const handleVerificationComplete = useCallback(() => {
    setLocalVerified(true)
    if (onVerificationComplete) {
      onVerificationComplete()
    }
  }, [onVerificationComplete])

  const cleanupTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
      console.log("[v0] Countdown timer cleaned up")
    }
  }, [])

  const startCountdownTimer = useCallback(() => {
    cleanupTimer()

    if (localCountdown <= 0) {
      console.log("[v0] Countdown already at zero, setting ready-to-finalize")
      setClaimState("ready-to-finalize")
      return
    }

    console.log("[v0] Starting countdown timer for:", localCountdown, "seconds")

    timerRef.current = setInterval(() => {
      setLocalCountdown((prev) => {
        const newValue = Math.max(0, prev - 1)
        console.log("[v0] Timer tick:", newValue)

        // Save to localStorage every 10 seconds
        if (userAddress && newValue % 10 === 0) {
          localStorage.setItem(`countdown_${userAddress}`, newValue.toString())
          localStorage.setItem(`claimTimestamp_${userAddress}`, Math.floor(Date.now() / 1000).toString())
        }

        if (newValue === 0) {
          console.log("[v0] Countdown complete! Automatically transitioning to finalize state")
          setClaimState("ready-to-finalize")

          if (userAddress) {
            localStorage.removeItem(`countdown_${userAddress}`)
            localStorage.removeItem(`claimTimestamp_${userAddress}`)
          }

          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("forceStatsRefresh", {
                detail: { type: "countdown-complete", userAddress },
              }),
            )
          }

          // Clean up timer
          if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
          }
        }

        return newValue
      })
    }, 1000)
  }, [localCountdown, userAddress, cleanupTimer])

  useEffect(() => {
    return () => {
      cleanupTimer()
    }
  }, [cleanupTimer])

  useEffect(() => {
    if (userAddress) {
      const verified = localStorage.getItem("zuckabot-verified")
      if (verified === "true") {
        setLocalVerified(true)
        if (onVerificationComplete) {
          onVerificationComplete()
        }
      }

      const storedCountdown = localStorage.getItem(`countdown_${userAddress}`)
      const storedTimestamp = localStorage.getItem(`claimTimestamp_${userAddress}`)
      const localClaimState = localStorage.getItem(`claim-initiated-${userAddress}`)

      if (pendingClaimTimestamp > 0 || localClaimState === "true") {
        if (secondsUntilFinalize > 0) {
          console.log("[v0] Using smart contract countdown:", secondsUntilFinalize, "seconds remaining")
          setLocalCountdown(secondsUntilFinalize)
          setClaimState("countdown")
        } else if (storedCountdown && storedTimestamp) {
          const savedTime = Number.parseInt(storedTimestamp)
          const currentTime = Math.floor(Date.now() / 1000)
          const elapsed = currentTime - savedTime
          const remainingTime = Math.max(0, Number.parseInt(storedCountdown) - elapsed)

          console.log("[v0] Restored countdown:", remainingTime, "seconds remaining")
          setLocalCountdown(remainingTime)

          if (remainingTime > 0) {
            setClaimState("countdown")
          } else {
            setClaimState("ready-to-finalize")
          }
        } else {
          setClaimState("ready-to-finalize")
        }
      } else {
        setClaimState("not-initiated")
      }
    }
  }, [userAddress, onVerificationComplete, pendingClaimTimestamp, secondsUntilFinalize])

  useEffect(() => {
    if (secondsUntilFinalize >= 0 && secondsUntilFinalize !== localCountdown) {
      const now = Date.now()
      if (now - lastUpdateRef.current > 1000) {
        // Throttle updates to once per second
        console.log("[v0] Syncing with smart contract:", secondsUntilFinalize)
        setLocalCountdown(secondsUntilFinalize)
        lastUpdateRef.current = now

        if (claimState === "not-initiated" && secondsUntilFinalize > 0) {
          setClaimState("countdown")
        } else if (secondsUntilFinalize === 0 && claimState === "countdown") {
          setClaimState("ready-to-finalize")
        }
      }
    }

    if (userAddress && secondsUntilFinalize >= 0) {
      localStorage.setItem(`countdown_${userAddress}`, secondsUntilFinalize.toString())
      localStorage.setItem(`claimTimestamp_${userAddress}`, Math.floor(Date.now() / 1000).toString())
    }
  }, [secondsUntilFinalize, userAddress, localCountdown, claimState])

  useEffect(() => {
    if (claimState === "countdown" && localCountdown > 0) {
      startCountdownTimer()
    } else if (localCountdown === 0 && claimState === "countdown") {
      console.log("[v0] Countdown reached zero, forcing transition to finalize")
      setClaimState("ready-to-finalize")
      cleanupTimer()
    } else {
      cleanupTimer()
    }
  }, [claimState, localCountdown, startCountdownTimer, cleanupTimer])

  const handleInitiateClaim = async () => {
    if (isInitiatingRef.current) {
      console.log("[v0] Initiate already in progress, ignoring duplicate request")
      return
    }

    try {
      console.log("[v0] Initiate claim button clicked")
      isInitiatingRef.current = true

      setClaimState("countdown")
      if (userAddress) {
        localStorage.setItem(`claim-initiated-${userAddress}`, "true")
        const initialCountdown = 10 * 60 // 10 minutes exactly
        setLocalCountdown(initialCountdown)
        localStorage.setItem(`countdown_${userAddress}`, initialCountdown.toString())
        localStorage.setItem(`claimTimestamp_${userAddress}`, Math.floor(Date.now() / 1000).toString())
      }

      const claimPromise = onInitiateClaim()
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Claim initiation timeout - please try again")), 30000),
      )

      await Promise.race([claimPromise, timeoutPromise])

      toast({
        title: "Claim Initiated! ⏰",
        description: "10-minute security countdown has started. Tokens will transfer automatically after finalization.",
      })

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("forceStatsRefresh", {
            detail: { type: "claim-initiated", userAddress },
          }),
        )
        window.dispatchEvent(
          new CustomEvent("claimInitiated", {
            detail: { userAddress, timestamp: Date.now() },
          }),
        )
      }
    } catch (error: any) {
      console.error("[v0] Failed to initiate claim:", error)
      setClaimState("not-initiated")
      if (userAddress) {
        localStorage.removeItem(`claim-initiated-${userAddress}`)
        localStorage.removeItem(`countdown_${userAddress}`)
        localStorage.removeItem(`claimTimestamp_${userAddress}`)
      }
      setLocalCountdown(0)

      toast({
        title: "Claim Failed",
        description: error.message || "Failed to initiate claim. Please check your connection and try again.",
        variant: "destructive",
      })
    } finally {
      setTimeout(() => {
        isInitiatingRef.current = false
      }, 2000)
    }
  }

  const handleFinalizeClaim = async () => {
    if (isFinalizingRef.current) {
      console.log("[v0] Finalize already in progress, ignoring duplicate request")
      return
    }

    const confirmed = confirm(
      "Finalize your claim and receive 1,500 ZUCKA tokens? This will transfer tokens instantly to your wallet.",
    )
    if (!confirmed) return

    try {
      console.log("[v0] Finalize claim button clicked")
      isFinalizingRef.current = true

      setClaimState("ready-to-finalize") // Keep state stable during processing

      const finalizePromise = onFinalizeClaim()
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Finalize timeout - please try again")), 45000),
      )

      await Promise.race([finalizePromise, timeoutPromise])

      if (userAddress) {
        localStorage.removeItem(`countdown_${userAddress}`)
        localStorage.removeItem(`claimTimestamp_${userAddress}`)
        localStorage.removeItem(`claim-initiated-${userAddress}`)
        setLocalCountdown(0)
        setClaimState("not-initiated")
        cleanupTimer()
        console.log("[v0] Finalize complete, cleaned up timers and storage")
      }

      toast({
        title: "Claim Finalized! 🎉",
        description: "1,500 ZUCKA tokens have been transferred to your wallet!",
      })

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("forceStatsRefresh", {
            detail: { type: "claim-finalized", userAddress, timestamp: Date.now() },
          }),
        )
        window.dispatchEvent(
          new CustomEvent("claimFinalized", {
            detail: { userAddress, timestamp: Date.now() },
          }),
        )

        // Additional aggressive refresh events
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent("forceStatsRefresh", {
              detail: { type: "claim-finalized-delayed", userAddress },
            }),
          )
        }, 2000)

        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent("forceStatsRefresh", {
              detail: { type: "claim-finalized-final", userAddress },
            }),
          )
        }, 5000)
      }
    } catch (error: any) {
      console.error("[v0] Failed to finalize claim:", error)
      toast({
        title: "Finalize Failed",
        description: error.message || "Failed to finalize claim. Please check your connection and try again.",
        variant: "destructive",
      })
    } finally {
      setTimeout(() => {
        isFinalizingRef.current = false
      }, 3000)
    }
  }

  if (!userAddress) {
    return (
      <Card className="glass crypto-glow">
        <CardContent className="pt-6 px-4 sm:px-6">
          <div className="text-center space-y-4">
            <Wallet className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground mx-auto" />
            <h3 className="text-lg sm:text-xl font-semibold">Connect Your Wallet</h3>
            <p className="text-sm sm:text-base text-muted-foreground">
              Connect your wallet to start the verification process and claim your tokens
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (hasClaimed) {
    return (
      <Card className="glass border-green-500/20 bg-green-500/5 crypto-glow">
        <CardContent className="pt-6 px-4 sm:px-6">
          <div className="text-center space-y-4">
            <CheckCircle className="h-12 w-12 sm:h-16 sm:w-16 text-green-500 mx-auto animate-pulse" />
            <h3 className="text-xl sm:text-2xl font-bold text-green-500">🎉 Congratulations! 🎉</h3>
            <div className="space-y-3">
              <p className="text-base sm:text-lg font-semibold text-green-600">
                Your 1,500 ZUCKA tokens have been successfully transferred!
              </p>
              <div className="glass rounded-xl p-4 border border-green-500/30 bg-green-500/10">
                <p className="text-sm sm:text-base text-foreground leading-relaxed">
                  🚀 <strong>Stay connected to our social platforms</strong> for the latest updates on our official
                  PancakeSwap launch and LP injection!
                </p>
              </div>
              <Badge variant="outline" className="px-4 py-2 border-green-500/50 text-green-600">
                <Coins className="h-4 w-4 mr-2" />
                1,500 ZUCKA Claimed ($75.00 Value)
              </Badge>
              <div className="flex justify-center pt-2">
                <StatsRefreshControl className="scale-90" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (claimState === "ready-to-finalize") {
    return (
      <Card className="glass border-green-500/20 bg-green-500/5 crypto-glow">
        <CardHeader className="px-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-green-500 text-lg sm:text-xl">
            <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            Ready to Finalize!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-4 sm:px-6">
          <div className="text-center space-y-2">
            <div className="text-2xl sm:text-3xl lg:text-6xl font-bold text-green-500 font-mono tracking-wider">
              00:00
            </div>
            <div className="text-xs sm:text-sm text-green-600 mt-2 font-semibold">
              ✅ Security countdown complete - Ready to finalize!
            </div>
          </div>

          <div className="glass rounded-xl p-3 sm:p-4 border border-green-500/20 bg-green-500/5 crypto-glow">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-green-500" />
              <span className="text-xs sm:text-sm font-semibold text-green-600">Instant Smart Contract Transfer</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Tokens will be transferred instantly and automatically from the ZuckaDistributor smart contract to your
              wallet upon finalization. The contract handles everything automatically.
            </p>
          </div>

          <Button
            onClick={handleFinalizeClaim}
            disabled={isLoading}
            className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 h-12 sm:h-11 crypto-glow neon-border animate-pulse"
            size="lg"
          >
            <Zap className="h-4 w-4 mr-2" />
            {isLoading ? "Processing..." : "Finalize Claim"}
          </Button>

          <div className="flex justify-center pt-2">
            <StatsRefreshControl />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (claimState === "countdown") {
    return (
      <Card className="glass border-blue-500/20 bg-blue-500/5 crypto-glow">
        <CardHeader className="px-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-blue-500 text-lg sm:text-xl">
            <Timer className="h-4 w-4 sm:h-5 sm:w-5" />
            Smart Contract Security Countdown
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
          <div className="text-center space-y-4">
            <div className="relative">
              <div className="text-3xl sm:text-4xl lg:text-6xl font-bold text-blue-500 font-mono tracking-wider">
                {formatCountdownTime(localCountdown)}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground mt-2">
                Synchronized instantly with smart contract (updates every 5s)
              </div>
            </div>

            <div className="w-full bg-muted rounded-full h-2 sm:h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-primary transition-all duration-1000 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-xs text-muted-foreground">{Math.round(progress)}% Complete</div>

            <div className="glass rounded-xl p-3 sm:p-4 border border-primary/20 crypto-glow">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="text-left">
                  <p className="text-xs sm:text-sm font-semibold text-blue-500 mb-1">
                    ZuckaDistributor Contract Security
                  </p>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>• 10-minute countdown synchronized exactly with smart contract timing</p>
                    <p>• Finalize button will appear automatically when timer reaches 00:00</p>
                    <p>• Tokens transfer instantly from ZuckaDistributor contract upon finalization</p>
                    <p>• No manual intervention required - fully automated blockchain process</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if ((isVerified || localVerified) && !hasClaimed && claimState === "not-initiated") {
    return (
      <Card className="glass crypto-glow">
        <CardHeader className="px-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Coins className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Ready to Claim from Smart Contract
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-4 sm:px-6">
          <div className="glass rounded-xl p-3 sm:p-4 border border-blue-500/20 bg-blue-500/5 crypto-glow">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500" />
              <span className="text-xs sm:text-sm font-semibold text-blue-600">Recommended Wallets</span>
            </div>
            <p className="text-xs text-muted-foreground">
              For the best experience, use <strong>MetaMask</strong> or <strong>Trust Wallet</strong> in your browser
              for seamless wallet connection and instant token transfers.
            </p>
          </div>

          <div className="glass rounded-xl p-3 sm:p-4 text-center space-y-2 crypto-glow">
            <p className="text-base sm:text-lg font-semibold">Your Verified Reward: 1,500 ZUCKA</p>
            <p className="text-xl sm:text-2xl font-bold gradient-text">$0.05 × 1,500 = $75.00</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Projected Value at PancakeSwap Launch</p>
          </div>

          <Button
            onClick={handleInitiateClaim}
            disabled={isLoading || isInitiatingRef.current}
            className="w-full gradient-bg text-white font-semibold py-3 h-12 sm:h-11"
            size="lg"
          >
            {isLoading || isInitiatingRef.current ? "Initiating..." : "Initiate Claim"}
          </Button>

          <div className="glass rounded-xl p-3 sm:p-4 border border-primary/20 crypto-glow">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
              <span className="text-xs sm:text-sm font-semibold gradient-text">Instant Smart Contract Process</span>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>1. Click "Initiate Claim" to start the ZuckaDistributor contract process</p>
              <p>2. Wait for 10-minute security countdown (synchronized with smart contract)</p>
              <p>3. "Finalize" button appears automatically when timer reaches 00:00</p>
              <p>4. Confirm to execute the smart contract function</p>
              <p>
                5. <strong>1,500 ZUCKA tokens transfer INSTANTLY</strong> to your wallet
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!isVerified && !localVerified) {
    return (
      <Card className="glass crypto-glow">
        <CardHeader className="px-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Gift className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Complete Social Media Verification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-4 sm:px-6">
          <div className="text-center space-y-4">
            <div className="glass rounded-xl p-4 border border-primary/20 crypto-glow">
              <div className="text-2xl font-bold gradient-text mb-2">1,500 ZUCKA Tokens</div>
              <div className="text-lg font-semibold text-primary mb-2">Worth $75.00</div>
              <p className="text-sm text-muted-foreground">
                Complete social media tasks to verify your eligibility for the pre-launch giveaway
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 bg-cyan-400 rounded-full" />
                <span>Join Telegram channel and share to 5+ people</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 bg-cyan-400 rounded-full" />
                <span>Follow X (Twitter) account and retweet</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 bg-cyan-400 rounded-full" />
                <span>Like Facebook page and share post</span>
              </div>
            </div>

            <Link href="/giveaway">
              <Button className="w-full gradient-bg text-white font-semibold py-3 h-12 sm:h-11" size="lg">
                <Gift className="h-4 w-4 mr-2" />
                Start Verification Process
                <ExternalLink className="h-4 w-4 ml-2" />
              </Button>
            </Link>

            <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
              <p className="text-xs text-muted-foreground text-center">
                💡 Complete all social media tasks to unlock your 1,500 ZUCKA token claim
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="glass crypto-glow">
      <CardContent className="pt-6 px-4 sm:px-6">
        <div className="text-center space-y-4">
          <Clock className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground mx-auto" />
          <h3 className="text-lg sm:text-xl font-semibold">Loading Claim Status...</h3>
          <p className="text-sm sm:text-base text-muted-foreground">
            Please wait while we sync your claim status with the smart contract
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
