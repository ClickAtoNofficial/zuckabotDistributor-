"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { WalletConnectModal } from "@/components/wallet-connect-modal"
import { Navigation } from "@/components/navigation"
import { ClientOnlyWrapper } from "@/components/client-only-wrapper"
import MinimalStats from "@/components/minimal-stats"
import { EnhancedClaimSection } from "@/components/enhanced-claim-section"
import { AddTokenButton } from "@/components/add-token-button"
import { LearnMoreSection } from "@/components/learn-more-section"
import { LaunchCountdown } from "@/components/launch-countdown"
import {
  connectWallet,
  getDistributorContractReadOnly,
  getDistributorContract,
  getUserClaimState,
  debouncedSaveToStorage,
  loadClaimStateFromStorage,
  clearClaimStateFromStorage,
  clearStorageTimers,
  DISTRIBUTOR_ADDRESS,
  ZUCKA_TOKEN_ADDRESS,
  TREASURY_ADDRESS,
} from "@/lib/web3"

function ZuckabotDAppContent() {
  const { toast } = useToast()

  // Wallet state
  const [userAddress, setUserAddress] = useState<string | null>(null)
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [walletError, setWalletError] = useState<string | null>(null)

  // FAQ state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null)

  // User state
  const [userState, setUserState] = useState({
    hasClaimed: false,
    pendingClaimTimestamp: 0,
    secondsUntilFinalize: 0,
    claimAmount: "0",
    claimFeeWei: "0",
  })

  const [isVerified, setIsVerified] = useState(false)
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const isInitiatingRef = useRef(false)
  const isFinalizingRef = useRef(false)

  const triggerStatsRefresh = useCallback(() => {
    console.log("[v0] 🔄 Triggering stats refresh after claim event")
    // Dispatch custom event for stats refresh
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("refreshStats"))
    }
  }, [])

  const contractAddresses = useMemo(
    () => [
      {
        name: "Zuckabot Token",
        address: ZUCKA_TOKEN_ADDRESS,
        icon: "💰",
        url: "https://bscscan.com/token/" + ZUCKA_TOKEN_ADDRESS,
      },
      {
        name: "Distributor",
        address: DISTRIBUTOR_ADDRESS,
        icon: "🔗",
        url: "https://bscscan.com/address/" + DISTRIBUTOR_ADDRESS,
      },
      {
        name: "Treasury",
        address: TREASURY_ADDRESS,
        icon: "🏦",
        url: "https://bscscan.com/address/" + TREASURY_ADDRESS,
      },
    ],
    [],
  )

  const faqData = useMemo(
    () => [
      {
        question: "What is the Zuckabot Pre-Launch Giveaway?",
        answer:
          "We're conducting a massive 200,000,000 ZUCKA token pre-launch giveaway to build a strong community and create viral adoption. This strategic giveaway helps establish our ecosystem before the official PancakeSwap launch on October 27th, 2025.",
      },
      {
        question: "Why are you giving away 200M tokens?",
        answer:
          "The pre-launch giveaway is part of our community-building and viral marketing strategy. By distributing tokens to early adopters, we're creating a strong foundation for the Zuckabot ecosystem and ensuring widespread adoption from day one.",
      },
      {
        question: "How do I claim my tokens?",
        answer:
          "Complete the social media verification tasks (join/follow/share on Telegram, Twitter, and Facebook), submit your proof links, wait for verification, then initiate your claim and wait 10 minutes before finalizing.",
      },
      {
        question: "How much can I claim?",
        answer:
          "Each wallet can claim 1,500 ZUCKA tokens through our distributor contract. At the projected launch price of $0.05, this equals $75 worth of tokens.",
      },
      {
        question: "Are there any fees to claim tokens?",
        answer:
          "Yes, there's a small gas fee (approximately $0.25 worth of BNB) required to finalize your claim. This covers the blockchain transaction costs and helps prevent spam claims. The fee is only charged when you finalize your claim.",
      },
      {
        question: "What are the social media requirements?",
        answer:
          "You must join our Telegram group, follow our Twitter account, like our Facebook page, and share/retweet/repost our promotional content to at least 5 people or groups. Then provide the proof links in our verification form.",
      },
      {
        question: "When will the token launch officially?",
        answer:
          "The official PancakeSwap launch is scheduled for October 27th, 2025, with an estimated launch price of $0.05 per ZUCKA. However, the launch may happen earlier if the 200M token pre-launch giveaway pool is exhausted.",
      },
      {
        question: "Is the token contract verified?",
        answer:
          "Yes! The Zuckabot token contract has been deployed, verified on BSCScan, and is fully transparent. You can view all contract details and transactions on the Binance Smart Chain explorer.",
      },
    ],
    [],
  )

  const cleanupIntervals = useCallback(() => {
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current)
      syncIntervalRef.current = null
      console.log("[v0] Sync interval cleaned up")
    }
    clearStorageTimers()
  }, [])

  useEffect(() => {
    return () => {
      cleanupIntervals()
    }
  }, [cleanupIntervals])

  const syncUserStateWithContract = useCallback(async (address: string) => {
    try {
      console.log("[v0] Syncing user state with contract for:", address)

      const contractState = await getUserClaimState(address)

      if (contractState) {
        const newState = {
          hasClaimed: contractState.hasClaimed,
          pendingClaimTimestamp: contractState.pendingClaimTimestamp,
          secondsUntilFinalize: contractState.secondsUntilFinalize,
        }

        // Only update state if there are actual changes to prevent unnecessary re-renders
        setUserState((prev) => {
          const hasChanges =
            prev.hasClaimed !== newState.hasClaimed ||
            prev.pendingClaimTimestamp !== newState.pendingClaimTimestamp ||
            prev.secondsUntilFinalize !== newState.secondsUntilFinalize

          if (hasChanges) {
            console.log("[v0] State changes detected, updating:", newState)
            return { ...prev, ...newState }
          }

          console.log("[v0] No state changes, keeping current state")
          return prev
        })

        debouncedSaveToStorage(
          `zuckabot-claim-${address.toLowerCase()}`,
          JSON.stringify({
            ...newState,
            lastUpdated: Date.now(),
          }),
          500,
        )

        console.log("[v0] User state synced successfully with contract:", newState)
        return contractState
      } else {
        throw new Error("No contract state received")
      }
    } catch (error) {
      console.error("[v0] Failed to sync user state with contract:", error)

      const storedState = loadClaimStateFromStorage(address)
      if (storedState) {
        console.log("[v0] Using stored state as fallback:", storedState)
        setUserState((prev) => ({
          ...prev,
          hasClaimed: storedState.hasClaimed || false,
          pendingClaimTimestamp: storedState.pendingClaimTimestamp || 0,
          secondsUntilFinalize: storedState.secondsUntilFinalize || 0,
        }))
        return storedState
      }

      throw error
    }
  }, [])

  useEffect(() => {
    const autoReconnectWallet = async () => {
      try {
        if (typeof window === "undefined") return

        const wasConnected = localStorage.getItem("zuckabot-wallet-connected")
        if (wasConnected === "true" && window.ethereum) {
          const accounts = await window.ethereum.request({ method: "eth_accounts" })
          if (accounts.length > 0) {
            setUserAddress(accounts[0])
            console.log("[v0] Auto-reconnected wallet:", accounts[0])
          } else {
            localStorage.removeItem("zuckabot-wallet-connected")
          }
        }
      } catch (error) {
        console.error("[v0] Auto-reconnect failed:", error)
        if (typeof window !== "undefined") {
          localStorage.removeItem("zuckabot-wallet-connected")
        }
      }
    }

    autoReconnectWallet()
  }, [])

  useEffect(() => {
    if (userAddress) {
      console.log("[v0] User address changed, syncing state:", userAddress)

      if (typeof window !== "undefined") {
        const verified = localStorage.getItem("zuckabot-verified")
        if (verified === "true") {
          setIsVerified(true)
        }
      }

      syncUserStateWithContract(userAddress)
    } else {
      cleanupIntervals()
    }
  }, [userAddress, syncUserStateWithContract, cleanupIntervals])

  useEffect(() => {
    if (userAddress && userState.pendingClaimTimestamp > 0 && userState.secondsUntilFinalize > 0) {
      console.log("[v0] Starting frequent contract sync during countdown")

      // Sync every 15 seconds during countdown instead of 30 seconds
      syncIntervalRef.current = setInterval(async () => {
        try {
          console.log("[v0] Periodic sync - checking contract state")
          await syncUserStateWithContract(userAddress)
        } catch (error) {
          console.error("[v0] Periodic sync failed:", error)
        }
      }, 15000) // Changed from 30000 (30 seconds) to 15000 (15 seconds)

      return () => {
        cleanupIntervals()
      }
    } else {
      cleanupIntervals()
    }
  }, [
    userAddress,
    userState.pendingClaimTimestamp,
    userState.secondsUntilFinalize,
    syncUserStateWithContract,
    cleanupIntervals,
  ])

  const copyToClipboard = useCallback(
    (text: string) => {
      if (typeof window !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(text)
        toast({
          title: "Copied",
          description: "Address copied to clipboard",
        })
      }
    },
    [toast],
  )

  const toggleFaq = useCallback(
    (index: number) => {
      setOpenFaqIndex(openFaqIndex === index ? null : index)
    },
    [openFaqIndex],
  )

  const handleInitiateClaim = async () => {
    if (isInitiatingRef.current) {
      console.log("[v0] Initiate already in progress, ignoring duplicate request")
      return
    }

    if (!userAddress) {
      toast({
        title: "Wallet Required",
        description: "Please connect your wallet first",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    isInitiatingRef.current = true

    try {
      console.log("[v0] Initiating claim for address:", userAddress)

      const preflightContract = await getDistributorContractReadOnly()
      if (!preflightContract) {
        throw new Error("Unable to connect to contract for pre-flight checks")
      }

      const [hasClaimed, pendingTimestamp] = await Promise.all([
        preflightContract.hasClaimed(userAddress),
        preflightContract.pendingClaimTimestamp(userAddress),
      ])

      if (hasClaimed) {
        throw new Error("You have already claimed your tokens")
      }

      if (pendingTimestamp > 0) {
        throw new Error("You already have a pending claim. Please wait for the countdown to finish.")
      }

      console.log("[v0] Pre-flight checks passed, proceeding with transaction...")

      const contractPromise = getDistributorContract()
      const contractTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Contract connection timeout")), 15000),
      )

      const contract = await Promise.race([contractPromise, contractTimeoutPromise])
      if (!contract) {
        throw new Error("Unable to connect to distributor contract")
      }

      console.log("[v0] Calling initiateClaim on smart contract...")

      let gasEstimate
      try {
        gasEstimate = await contract.initiateClaim.estimateGas()
        console.log("[v0] Gas estimate:", gasEstimate.toString())
      } catch (gasError: any) {
        console.warn("[v0] Gas estimation failed:", gasError.message)
      }

      const txOptions: any = {}
      if (gasEstimate) {
        txOptions.gasLimit = (gasEstimate * 120n) / 100n
      }

      const txPromise = contract.initiateClaim(txOptions)
      const txTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Transaction timeout - please try again")), 30000),
      )

      const tx = await Promise.race([txPromise, txTimeoutPromise])
      console.log("[v0] Transaction sent:", tx.hash)

      toast({
        title: "Claim Initiated! ⏰",
        description: "Transaction sent. Waiting for confirmation...",
      })

      const receiptPromise = tx.wait()
      const receiptTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Transaction confirmation timeout")), 45000),
      )

      const receipt = await Promise.race([receiptPromise, receiptTimeoutPromise])
      console.log("[v0] Transaction confirmed:", receipt.hash)

      console.log("[v0] Waiting for blockchain state to update...")
      await new Promise((resolve) => setTimeout(resolve, 3000))

      console.log("[v0] Getting actual contract state after transaction confirmation...")
      const contractState = await syncUserStateWithContract(userAddress)

      if (!contractState || contractState.pendingClaimTimestamp === 0) {
        console.warn("[v0] Contract state sync failed or returned invalid state, using fallback")
        throw new Error("Failed to get valid contract state after initiate claim")
      }

      toast({
        title: "Claim Initiated Successfully! ⏰",
        description: "10-minute security countdown has started. You can finalize after the timer ends.",
      })

      console.log("[v0] ✅ Claim initiated successfully")

      setTimeout(() => {
        triggerStatsRefresh()
      }, 2000)

      setTimeout(async () => {
        try {
          console.log("[v0] Additional sync 15 seconds after transaction...")
          await syncUserStateWithContract(userAddress)
        } catch (retryError) {
          console.error("[v0] Retry sync failed:", retryError)
        }
      }, 15000)
    } catch (error: any) {
      console.error("[v0] Failed to initiate claim:", error)

      let errorMessage = error.message || "Failed to initiate claim. Please try again."

      if (error.message?.includes("user rejected")) {
        errorMessage = "Transaction was rejected by user"
      } else if (error.message?.includes("insufficient funds")) {
        errorMessage = "Insufficient BNB for gas fees. Please add more BNB to your wallet."
      } else if (error.message?.includes("already claimed")) {
        errorMessage = "You have already claimed your tokens"
      } else if (error.message?.includes("pending claim")) {
        errorMessage = "You already have a pending claim. Please wait for the countdown to finish."
      } else if (error.message?.includes("timeout")) {
        errorMessage = "Transaction timed out. Please try again with a higher gas fee."
      }

      toast({
        title: "Claim Failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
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

    if (!userAddress) {
      toast({
        title: "Wallet Required",
        description: "Please connect your wallet first",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    isFinalizingRef.current = true

    try {
      console.log("[v0] Finalizing claim for address:", userAddress)

      const preflightContract = await getDistributorContractReadOnly()
      if (!preflightContract) {
        throw new Error("Unable to connect to contract for pre-flight checks")
      }

      const [hasClaimed, pendingTimestamp, secondsUntilFinalize] = await Promise.all([
        preflightContract.hasClaimed(userAddress),
        preflightContract.pendingClaimTimestamp(userAddress),
        preflightContract.secondsUntilFinalize(userAddress),
      ])

      if (hasClaimed) {
        throw new Error("You have already claimed your tokens")
      }

      if (pendingTimestamp === 0) {
        throw new Error("No pending claim found. Please initiate a claim first.")
      }

      if (secondsUntilFinalize > 0) {
        throw new Error(`Please wait ${Math.ceil(Number(secondsUntilFinalize) / 60)} more minutes before finalizing`)
      }

      console.log("[v0] Pre-flight checks passed for finalization...")

      const contractPromise = getDistributorContract()
      const contractTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Contract connection timeout")), 15000),
      )

      const contract = await Promise.race([contractPromise, contractTimeoutPromise])
      if (!contract) {
        throw new Error("Unable to connect to distributor contract")
      }

      console.log("[v0] Calling finalizeClaim on smart contract...")

      let gasEstimate
      let claimFeeWei = userState.claimFeeWei

      try {
        // Get the latest claim fee from contract in case it changed
        const latestClaimFee = await contract.requiredClaimWei()
        claimFeeWei = latestClaimFee.toString()
        console.log("[v0] Latest claim fee from contract:", claimFeeWei)

        gasEstimate = await contract.finalizeClaim.estimateGas({ value: claimFeeWei })
        console.log("[v0] Finalize gas estimate:", gasEstimate.toString())
      } catch (gasError: any) {
        console.warn("[v0] Finalize gas estimation failed:", gasError.message)
        gasEstimate = BigInt(300000) // 300k gas as fallback
      }

      const txOptions: any = { value: claimFeeWei }
      if (gasEstimate) {
        txOptions.gasLimit = (gasEstimate * 130n) / 100n // 30% buffer instead of 25%
      }

      console.log("[v0] Transaction options:", txOptions)

      const txPromise = contract.finalizeClaim(txOptions)
      const txTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Transaction timeout - please try again")), 45000),
      )

      const tx = await Promise.race([txPromise, txTimeoutPromise])
      console.log("[v0] Finalize transaction sent:", tx.hash)

      toast({
        title: "Finalizing Claim...",
        description: "Transaction sent. Waiting for confirmation...",
      })

      const receiptPromise = tx.wait()
      const receiptTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Transaction confirmation timeout")), 60000),
      )

      const receipt = await Promise.race([receiptPromise, receiptTimeoutPromise])
      console.log("[v0] Finalize transaction confirmed:", receipt.hash)

      setUserState((prev) => ({
        ...prev,
        hasClaimed: true,
        pendingClaimTimestamp: 0,
        secondsUntilFinalize: 0,
      }))

      clearClaimStateFromStorage(userAddress)
      cleanupIntervals()

      debouncedSaveToStorage(
        `zuckabot-claim-${userAddress.toLowerCase()}`,
        JSON.stringify({
          hasClaimed: true,
          pendingClaimTimestamp: 0,
          secondsUntilFinalize: 0,
          finalizedAt: Date.now(),
          finalTxHash: receipt.hash,
        }),
        100,
      )

      toast({
        title: "🎉 Congratulations! Tokens Transferred INSTANTLY! 🎉",
        description:
          "1,500 ZUCKA tokens have been successfully transferred to your wallet! Check your balance now. Stay connected to our social platforms for LP launch updates.",
      })

      console.log("[v0] ✅ Claim finalized successfully")

      setTimeout(() => {
        triggerStatsRefresh()
      }, 2000)
    } catch (error: any) {
      console.error("[v0] Failed to finalize claim:", error)

      let errorMessage = error.message || "Failed to finalize claim. Please try again."

      if (error.message?.includes("user rejected")) {
        errorMessage = "Transaction was rejected by user"
      } else if (error.message?.includes("insufficient funds")) {
        errorMessage = "Insufficient BNB for gas fees and claim fee. Please add more BNB to your wallet."
      } else if (error.message?.includes("already claimed")) {
        errorMessage = "You have already claimed your tokens"
        // Update state to reflect claimed status
        setUserState((prev) => ({ ...prev, hasClaimed: true }))
      } else if (error.message?.includes("No pending claim")) {
        errorMessage = "No pending claim found. Please initiate a claim first."
        // Reset claim state
        setUserState((prev) => ({ ...prev, pendingClaimTimestamp: 0, secondsUntilFinalize: 0 }))
      } else if (error.message?.includes("wait") && error.message?.includes("minutes")) {
        errorMessage = error.message
      } else if (error.message?.includes("timeout")) {
        errorMessage = "Transaction timed out. Please try again with a higher gas fee."
      } else if (error.code === 4001) {
        errorMessage = "Transaction was cancelled by user"
      } else if (error.code === -32603) {
        errorMessage = "Internal JSON-RPC error. Please try again."
      }

      toast({
        title: "Finalize Failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setTimeout(() => {
        isFinalizingRef.current = false
      }, 5000) // Increased timeout to prevent rapid clicking
    }
  }

  const handleVerificationComplete = () => {
    // Placeholder for verification complete logic
  }

  const handleModalClose = () => {
    setIsWalletModalOpen(false)
  }

  const handleWalletConnect = async (walletType: string) => {
    setIsLoading(true)
    setWalletError(null)

    try {
      console.log(`[v0] Attempting to connect ${walletType} wallet...`)

      toast({
        title: "Connecting...",
        description: `Connecting to ${walletType}. Please check your wallet.`,
      })

      const address = await connectWallet(walletType)

      if (address) {
        setUserAddress(address)
        if (typeof window !== "undefined") {
          localStorage.setItem("zuckabot-wallet-connected", "true")
        }
        setIsWalletModalOpen(false)

        toast({
          title: "Wallet Connected",
          description: `Successfully connected to ${walletType}`,
        })

        console.log(`[v0] Successfully connected ${walletType}:`, address)
      } else {
        throw new Error("No address returned from wallet connection")
      }
    } catch (error: any) {
      console.error(`[v0] Failed to connect ${walletType}:`, error)
      setWalletError(error.message || `Failed to connect ${walletType}`)

      toast({
        title: "Connection Failed",
        description: error.message || `Failed to connect ${walletType}`,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleWalletDisconnect = () => {
    cleanupIntervals()

    setUserAddress(null)
    if (typeof window !== "undefined") {
      localStorage.removeItem("zuckabot-wallet-connected")
      localStorage.removeItem("zuckabot-verified")
    }
    setIsVerified(false)

    setUserState({
      hasClaimed: false,
      pendingClaimTimestamp: 0,
      secondsUntilFinalize: 0,
      claimAmount: "0",
      claimFeeWei: "0",
    })

    toast({
      title: "Wallet Disconnected",
      description: "Your wallet has been disconnected successfully",
    })
  }

  return (
    <div className="min-h-screen bg-background grid-pattern w-full overflow-x-hidden">
      <header className="bg-gradient-to-r from-primary via-green-600 to-secondary text-white sticky top-0 z-40 shadow-2xl backdrop-blur-md border-b border-white/10 w-full">
        <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 py-2 sm:py-3 md:py-4">
          <div className="flex items-center justify-between gap-1 sm:gap-2 md:gap-4 w-full">
            <div className="flex items-center gap-1 sm:gap-2 md:gap-3 min-w-0 flex-1 max-w-[60%] sm:max-w-none">
              <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-lg sm:rounded-xl md:rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center neon-border float-animation flex-shrink-0">
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/zuckabot_face_256-x39uyvoUgLXRJrukadrRnF7sOMJnIj.png"
                  alt="ZuckaBot"
                  className="w-4 h-4 sm:w-6 sm:h-6 md:w-8 md:h-8 lg:w-10 lg:h-10 object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-sm sm:text-lg md:text-xl lg:text-2xl font-serif font-bold neon-glow truncate">
                  ZuckaBot
                </h1>
                <p className="text-xs sm:text-sm text-white/90 flex items-center gap-1 font-sans truncate">
                  <span>🤖</span>
                  <span className="hidden xs:inline">AI-Powered Blockchain Future</span>
                  <span className="xs:hidden">AI Blockchain</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="bg-secondary/20 text-white border-secondary/50 hover:bg-secondary/30 backdrop-blur-sm hidden lg:flex crypto-glow text-xs"
              >
                <span className="mr-1">🎁</span>
                Rewards
              </Button>

              {userAddress ? (
                <div className="flex items-center gap-1">
                  <Badge className="glass-card text-primary px-1 sm:px-2 md:px-3 py-1 backdrop-blur-sm border-2 border-primary/60 text-xs shadow-lg crypto-glow">
                    <span className="mr-1">👛</span>
                    <span className="font-semibold text-xs">
                      {userAddress.slice(0, 3)}...{userAddress.slice(-2)}
                    </span>
                  </Badge>
                  <Button
                    onClick={handleWalletDisconnect}
                    variant="outline"
                    size="sm"
                    className="bg-red-500/20 text-red-300 border-red-400/50 hover:bg-red-500/30 backdrop-blur-sm text-xs px-1 sm:px-2 py-1 shadow-lg"
                  >
                    ×
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => setIsWalletModalOpen(true)}
                  className="gradient-bg text-white px-2 sm:px-3 md:px-4 lg:px-6 py-1 sm:py-2 crypto-glow text-xs sm:text-sm font-semibold border-2 border-secondary/30 shadow-lg"
                >
                  <span className="sm:hidden">Connect</span>
                  <span className="hidden sm:inline">Connect Wallet</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <Navigation />

      <main className="w-full max-w-7xl mx-auto px-2 sm:px-4 md:px-6 py-3 sm:py-4 md:py-6 lg:py-8 space-y-6 sm:space-y-8 md:space-y-10 lg:space-y-12 overflow-x-hidden">
        <section className="text-center space-y-4 sm:space-y-6 md:space-y-8 lg:space-y-10 py-4 sm:py-6 md:py-8 lg:py-12 xl:py-16 w-full">
          <div className="space-y-3 sm:space-y-4 md:space-y-6">
            <div className="space-y-1 sm:space-y-2 md:space-y-4">
              <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-serif font-black gradient-text neon-glow leading-tight px-1">
                AI Innovation Meets
              </h2>
              <h3 className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-serif font-bold text-secondary gradient-text leading-tight px-1">
                Decentralized Finance
              </h3>
            </div>

            <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:w-24 lg:w-32 lg:h-32 xl:w-40 xl:h-40 mx-auto rounded-xl sm:rounded-2xl md:rounded-3xl glass-card flex items-center justify-center neon-border float-animation pulse-glow">
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/zuckabot_face_256-x39uyvoUgLXRJrukadrRnF7sOMJnIj.png"
                alt="ZuckaBot Logo"
                className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 lg:w-20 lg:w-20 xl:w-24 xl:h-24 object-contain"
              />
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-serif font-black gradient-text neon-glow leading-tight px-1 sm:px-2">
              ZuckaBot Pre-Launch Giveaway
            </h1>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed font-sans text-balance px-2 sm:px-4">
              Experience the future of AI-powered cryptocurrency with ZuckaBot - inspired by Mark Zuckerberg's
              groundbreaking AI innovations. Join our exclusive pre-launch giveaway where artificial intelligence meets
              decentralized finance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-6 max-w-4xl mx-auto px-1 sm:px-2">
            <div className="glass-card p-3 sm:p-4 md:p-6 lg:p-8 rounded-xl sm:rounded-2xl md:rounded-3xl border-2 border-primary/30 neon-border crypto-glow">
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-primary mb-1 sm:mb-2 md:mb-3 gradient-text leading-tight">
                200,000,000 ZUCKA
              </div>
              <div className="text-xs sm:text-sm md:text-base lg:text-lg text-muted-foreground font-semibold">
                Pre-Launch Giveaway Pool
              </div>
            </div>
            <div className="glass-card p-3 sm:p-4 md:p-6 lg:p-8 rounded-xl sm:rounded-2xl md:rounded-3xl border-2 border-secondary/30 neon-border crypto-glow">
              <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-secondary mb-1 sm:mb-2 md:mb-3 gradient-text leading-tight">
                $0.05 per ZUCKA
              </div>
              <div className="text-xs sm:text-sm md:text-base lg:text-lg text-muted-foreground font-semibold">
                Projected Launch Price
              </div>
            </div>
          </div>

          <div className="glass-card p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl md:rounded-2xl border-2 border-primary/20 max-w-3xl mx-auto">
            <p className="text-xs sm:text-sm md:text-base lg:text-lg xl:text-xl text-foreground leading-relaxed px-1">
              Building a strong community through strategic token distribution. Get your share before the official
              PancakeSwap launch on <span className="text-primary font-bold gradient-text">October 27th, 2025</span> at
              an estimated price of <span className="text-secondary font-bold gradient-text">$0.05 per ZUCKA</span>.
              Launch may happen earlier if the 200M pre-launch giveaway pool is exhausted.
            </p>
          </div>
        </section>

        <div className="w-full">
          <MinimalStats />
        </div>

        <div className="w-full">
          <LaunchCountdown />
        </div>

        <div className="w-full">
          <EnhancedClaimSection
            userAddress={userAddress}
            hasClaimed={userState.hasClaimed}
            pendingClaimTimestamp={userState.pendingClaimTimestamp}
            claimAmount={userState.claimAmount}
            claimFeeWei={userState.claimFeeWei}
            secondsUntilFinalize={userState.secondsUntilFinalize}
            isLoading={isLoading}
            isVerified={isVerified}
            onVerificationComplete={handleVerificationComplete}
            onInitiateClaim={handleInitiateClaim}
            onFinalizeClaim={handleFinalizeClaim}
          />
        </div>

        <div className="w-full">
          <AddTokenButton userAddress={userAddress} />
        </div>

        <section className="space-y-3 sm:space-y-4 md:space-y-6 lg:space-y-8 w-full">
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-serif font-black text-center gradient-text neon-glow px-1">
            Verified Smart Contracts
          </h2>
          <div className="grid gap-3 sm:gap-4 md:gap-6 lg:gap-8 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full">
            {contractAddresses.map((contract, index) => (
              <div
                key={index}
                className="glass-card p-3 sm:p-4 md:p-6 lg:p-8 rounded-xl sm:rounded-2xl md:rounded-3xl border-2 border-primary/20 neon-border crypto-glow w-full"
              >
                <div className="flex items-center gap-2 sm:gap-3 md:gap-4 mb-3 sm:mb-4 md:mb-6">
                  <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl">{contract.icon}</span>
                  <h3 className="font-bold text-sm sm:text-base md:text-lg lg:text-xl gradient-text text-left leading-tight">
                    {contract.name}
                  </h3>
                </div>
                <div className="space-y-2 sm:space-y-3 md:space-y-4">
                  <div className="font-mono text-xs sm:text-sm bg-muted/80 p-2 sm:p-3 md:p-4 rounded-md sm:rounded-lg md:rounded-xl break-all border border-primary/20 w-full overflow-hidden">
                    {contract.address}
                  </div>
                  <div className="flex gap-1 sm:gap-2 md:gap-3 w-full">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(contract.address)}
                      className="flex-1 border-primary/30 hover:border-primary/60 crypto-glow text-xs sm:text-sm px-2 py-1"
                    >
                      Copy
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          window.open(contract.url, "_blank")
                        }
                      }}
                      className="flex-1 border-secondary/30 hover:border-secondary/60 crypto-glow text-xs sm:text-sm px-2 py-1"
                    >
                      <span className="sm:hidden">BSCScan</span>
                      <span className="hidden sm:inline">View on BSCScan</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Learn More Section */}
        <LearnMoreSection />

        <section className="space-y-3 sm:space-y-4 md:space-y-6 lg:space-y-8 w-full">
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-serif font-black text-center gradient-text neon-glow px-1">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3 sm:space-y-4 md:space-y-6 max-w-4xl mx-auto w-full">
            {faqData.map((faq, index) => (
              <div
                key={index}
                className="glass-card rounded-xl sm:rounded-2xl md:rounded-3xl border-2 border-primary/20 neon-border overflow-hidden crypto-glow w-full"
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full p-3 sm:p-4 md:p-6 lg:p-8 text-left hover:bg-primary/5 transition-colors"
                >
                  <div className="flex justify-between items-center gap-2">
                    <h3 className="font-bold text-secondary text-sm sm:text-base md:text-lg leading-tight text-balance">
                      {faq.question}
                    </h3>
                    <span className="text-primary text-lg flex-shrink-0">{openFaqIndex === index ? "−" : "+"}</span>
                  </div>
                </button>
                {openFaqIndex === index && (
                  <div className="px-3 sm:px-4 md:px-6 lg:px-8 pb-3 sm:pb-4 md:pb-6 lg:pb-8">
                    <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Wallet Connect Modal */}
        <WalletConnectModal
          isOpen={isWalletModalOpen}
          onClose={handleModalClose}
          onConnect={handleWalletConnect}
          error={walletError}
        />
      </main>

      <footer className="bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 border-t border-primary/20 mt-4 sm:mt-6 md:mt-8 w-full">
        <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8">
          <div className="flex flex-col items-center space-y-3 sm:space-y-4 text-center">
            <div className="flex items-center gap-2 sm:gap-3">
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/zuckabot_face_256-BAhGcccC22GRGc3MlTEuJTr9VXRM0h.png"
                alt="ZuckaBot Logo"
                className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 object-contain"
              />
              <span className="text-base sm:text-lg md:text-xl font-serif font-bold gradient-text">ZuckaBot</span>
            </div>

            <div className="glass-card p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl border-2 border-secondary/30 max-w-2xl w-full">
              <div className="flex items-center justify-center gap-1 sm:gap-2 mb-1 sm:mb-2">
                <span className="text-lg sm:text-xl">📱</span>
                <h3 className="font-bold text-secondary text-sm sm:text-base md:text-lg leading-tight text-balance">
                  Best Experience Tip
                </h3>
              </div>
              <p className="text-xs sm:text-sm md:text-base text-muted-foreground leading-relaxed">
                For the best experience and easy wallet connection, we recommend using your wallet's built-in browser
                (MetaMask Browser, Trust Wallet Browser, etc.) to access this dApp.
              </p>
            </div>

            <div className="text-xs sm:text-sm text-muted-foreground">
              <p>© 2025 ZuckaBot. AI-Powered Blockchain Innovation.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function ZuckabotDAppClient() {
  return (
    <ClientOnlyWrapper>
      <ZuckabotDAppContent />
    </ClientOnlyWrapper>
  )
}
