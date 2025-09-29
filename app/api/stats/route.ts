import { NextResponse } from "next/server"
import { ethers } from "ethers"

// Contract configuration
const DISTRIBUTOR_ADDRESS = "0xec222Dba73C17877773E411D15904bf205FbA149"
const ZUCKA_TOKEN_ADDRESS = "0x54bff3901d7d27ffe21b9a23bc8efb48c9847048"

// Simplified ABI with only the functions we need
const DISTRIBUTOR_ABI = [
  {
    inputs: [],
    name: "CLAIM_AMOUNT",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalClaimedTokens",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalDonatedBNB",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "requiredClaimWei",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "getTotals",
    outputs: [
      { internalType: "uint256", name: "tokensDistributed", type: "uint256" },
      { internalType: "uint256", name: "bnbCollectedWei", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
]

export async function GET(request: Request) {
  const startTime = Date.now()

  try {
    console.log("[v0] 🚀 Starting ZuckaDistributor stats fetch...")

    const rpcEndpoints = [
      "https://rpc.ankr.com/bsc",
      "https://bsc-dataseed1.defibit.io/",
      "https://bsc-dataseed.binance.org/",
    ]

    let provider = null
    let contract = null

    // Try each RPC endpoint until one works
    for (const rpc of rpcEndpoints) {
      try {
        console.log(`[v0] 🔗 Trying RPC: ${rpc}`)
        provider = new ethers.JsonRpcProvider(rpc)
        contract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, provider)

        // Test the connection with a quick call
        await Promise.race([
          contract.CLAIM_AMOUNT(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 5000)),
        ])

        console.log(`[v0] ✅ Connected to ${rpc}`)
        break
      } catch (error) {
        console.log(`[v0] ❌ Failed ${rpc}:`, error.message)
        continue
      }
    }

    if (!contract) {
      throw new Error("All BSC RPC endpoints failed")
    }

    console.log("[v0] 📞 Making contract calls...")

    const callWithTimeout = async (name: string, call: Promise<any>) => {
      try {
        const result = await Promise.race([
          call,
          new Promise((_, reject) => setTimeout(() => reject(new Error(`${name} timeout`)), 8000)),
        ])
        console.log(`[v0] ✅ ${name}:`, result.toString())
        return result
      } catch (error) {
        console.log(`[v0] ❌ ${name} failed:`, error.message)
        throw error
      }
    }

    const claimAmount = await callWithTimeout("CLAIM_AMOUNT", contract.CLAIM_AMOUNT())
    const totalClaimedTokens = await callWithTimeout("totalClaimedTokens", contract.totalClaimedTokens())
    const totalGiveawayBNB = await callWithTimeout("totalDonatedBNB", contract.totalDonatedBNB())
    const requiredClaimWei = await callWithTimeout("requiredClaimWei", contract.requiredClaimWei())

    console.log("[v0] 🧮 Processing contract data...")

    const totalPool = 200_000_000 // 200M ZUCKA giveaway pool
    const individualReward = Number(ethers.formatUnits(claimAmount, 18)) // Should be 1500 ZUCKA
    const claimedTokens = Number(ethers.formatUnits(totalClaimedTokens, 18))
    const currentClaims = Math.max(0, Math.floor(claimedTokens / individualReward))
    const remainingTokens = Math.max(0, totalPool - claimedTokens)
    const maxClaims = Math.floor(totalPool / individualReward) // 133,333 max claims
    const remainingClaims = Math.max(0, maxClaims - currentClaims)
    const requiredClaimBNB = Number(ethers.formatEther(requiredClaimWei))
    const totalBNBCollected = Number(ethers.formatEther(totalGiveawayBNB))

    const stats = {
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
      responseTime: Date.now() - startTime,
      contractAddress: DISTRIBUTOR_ADDRESS,
    }

    console.log("[v0] ✅ Stats processed successfully:", {
      claimedTokens: stats.claimedTokens,
      currentClaims: stats.currentClaims,
      remainingClaims: stats.remainingClaims,
      responseTime: `${stats.responseTime}ms`,
    })

    return NextResponse.json(
      {
        success: true,
        message: "Live giveaway statistics from ZuckaDistributor smart contract",
        stats,
        timestamp: Date.now(),
      },
      {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "X-Processing-Time": `${stats.responseTime}ms`,
        },
      },
    )
  } catch (error: any) {
    const processingTime = Date.now() - startTime
    console.error("[v0] ❌ Stats API Error:", error.message)

    const fallbackStats = {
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
      contractStatus: "ERROR - Using Fallback Data",
      responseTime: processingTime,
      contractAddress: DISTRIBUTOR_ADDRESS,
      error: error.message,
    }

    return NextResponse.json(
      {
        success: false,
        message: "Contract connection failed - using fallback giveaway data",
        stats: fallbackStats,
        error: error.message,
        timestamp: Date.now(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-cache",
          "X-Fallback-Mode": "true",
          "X-Processing-Time": `${processingTime}ms`,
        },
      },
    )
  }
}
