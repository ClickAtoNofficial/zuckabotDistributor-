import { ethers } from "ethers"
import { DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, getProvider } from "./web3"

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

let statsCache: StatsData | null = null
let lastFetchTime = 0
const CACHE_DURATION = 3000 // 3 seconds cache

export async function fetchStats(): Promise<StatsData | null> {
  const now = Date.now()

  // Return cached data if still fresh
  if (statsCache && now - lastFetchTime < CACHE_DURATION) {
    console.log("[v0] 📊 Returning cached stats")
    return statsCache
  }

  try {
    console.log("[v0] 📞 Fetching fresh contract stats...")

    const provider = await getProvider()
    if (!provider) {
      throw new Error("No provider available")
    }

    const contract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, provider)

    // Fetch all required data in parallel with timeout
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("Contract call timeout")), 10000))

    const dataPromise = Promise.all([
      contract.CLAIM_AMOUNT(),
      contract.totalClaimedTokens(),
      contract.totalDonatedBNB(),
      contract.requiredClaimWei(),
    ])

    const [claimAmount, totalClaimedTokens, totalDonatedBNB, requiredClaimWei] = (await Promise.race([
      dataPromise,
      timeout,
    ])) as any[]

    // Calculate stats
    const totalPool = 200_000_000 // 200M ZUCKA giveaway pool
    const individualReward = Number(ethers.formatUnits(claimAmount, 18))
    const claimedTokens = Number(ethers.formatUnits(totalClaimedTokens, 18))
    const currentClaims = Math.max(0, Math.floor(claimedTokens / individualReward))
    const remainingTokens = Math.max(0, totalPool - claimedTokens)
    const maxClaims = Math.floor(totalPool / individualReward)
    const remainingClaims = Math.max(0, maxClaims - currentClaims)
    const requiredClaimBNB = Number(ethers.formatEther(requiredClaimWei))
    const totalBNBCollected = Number(ethers.formatEther(totalDonatedBNB))

    const stats: StatsData = {
      totalPool,
      claimedTokens: Math.floor(claimedTokens),
      currentClaims,
      individualReward: Math.floor(individualReward),
      isActive: remainingTokens > 0,
      remainingTokens: Math.floor(remainingTokens),
      remainingClaims,
      bnbCollected: Number(totalBNBCollected.toFixed(6)),
      requiredClaimBNB: Number(requiredClaimBNB.toFixed(6)),
      percentageClaimed: Number(((claimedTokens / totalPool) * 100).toFixed(4)),
      lastUpdated: new Date().toISOString(),
      contractStatus: "LIVE",
    }

    // Update cache
    statsCache = stats
    lastFetchTime = now

    console.log("[v0] ✅ Stats fetched successfully:", {
      currentClaims: stats.currentClaims,
      claimedTokens: stats.claimedTokens,
      bnbCollected: stats.bnbCollected,
    })

    return stats
  } catch (error) {
    console.error("[v0] ❌ Failed to fetch stats:", error)

    // Return cached data if available, even if stale
    if (statsCache) {
      console.log("[v0] 📊 Returning stale cached stats due to error")
      return statsCache
    }

    // Return fallback data if no cache available
    console.log("[v0] 📊 Returning fallback stats data")
    const fallbackStats: StatsData = {
      totalPool: 200_000_000,
      claimedTokens: 0,
      currentClaims: 0,
      individualReward: 1500,
      isActive: true,
      remainingTokens: 200_000_000,
      remainingClaims: 133333,
      bnbCollected: 0,
      requiredClaimBNB: 0.001,
      percentageClaimed: 0,
      lastUpdated: new Date().toISOString(),
      contractStatus: "Connecting to Blockchain...",
    }

    return fallbackStats
  }
}

// Force refresh stats (clears cache)
export function refreshStats(): Promise<StatsData | null> {
  console.log("[v0] 🔄 Force refreshing stats...")
  statsCache = null
  lastFetchTime = 0
  return fetchStats()
}

// Get cached stats without fetching
export function getCachedStats(): StatsData | null {
  return statsCache
}
