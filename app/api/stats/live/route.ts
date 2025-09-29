import { NextResponse } from "next/server"
import { ethers } from "ethers"

const DISTRIBUTOR_ADDRESS = "0xec222Dba73C17877773E411D15904bf205FbA149"
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHANNEL_ID = process.env.CHANNEL_ID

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
    name: "getTotals",
    outputs: [
      { internalType: "uint256", name: "tokensDistributed", type: "uint256" },
      { internalType: "uint256", name: "bnbCollectedWei", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "getLatestBNBPrice18",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
]

const getProvider = async () => {
  const rpcEndpoints = [
    "https://rpc.ankr.com/bsc",
    "https://bsc-dataseed1.defibit.io/",
    "https://bsc-dataseed.binance.org/",
  ]

  for (const rpc of rpcEndpoints) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc)
      await provider.getBlockNumber()
      return provider
    } catch (error) {
      continue
    }
  }
  throw new Error("All RPC endpoints failed")
}

export async function GET() {
  try {
    console.log("[v0] Fetching live stats for real-time updates...")

    const provider = await getProvider()
    const contract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, provider)

    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 12000))

    const dataPromise = Promise.all([contract.getTotals(), contract.CLAIM_AMOUNT(), contract.getLatestBNBPrice18()])

    const [totals, claimAmount, bnbPriceWei] = await Promise.race([dataPromise, timeoutPromise])

    const [tokensDistributed, bnbCollectedWei] = totals
    const totalPool = 200_000_000
    const individualReward = Number(ethers.formatUnits(claimAmount, 18))
    const claimedTokens = Number(ethers.formatUnits(tokensDistributed, 18))
    const currentClaims = Math.floor(claimedTokens / individualReward)
    const remainingTokens = totalPool - claimedTokens
    const maxClaims = Math.floor(totalPool / individualReward)
    const remainingClaims = maxClaims - currentClaims
    const isActive = remainingTokens > 0

    const stats = {
      totalPool,
      claimedTokens: Math.floor(claimedTokens),
      currentClaims,
      individualReward: Math.floor(individualReward),
      isActive,
      remainingTokens: Math.floor(remainingTokens),
      remainingClaims,
      bnbCollected: Number(ethers.formatEther(bnbCollectedWei)),
      bnbPrice: Number(ethers.formatUnits(bnbPriceWei, 18)).toFixed(2),
      percentageClaimed: ((claimedTokens / totalPool) * 100).toFixed(1),
      lastUpdated: new Date().toISOString(),
    }

    // Only return stats data, don't send to Telegram automatically
    console.log("[v0] Stats fetched successfully, Telegram posting disabled")

    return NextResponse.json({
      success: true,
      message: "Live statistics fetched successfully",
      stats,
    })
  } catch (error: any) {
    console.error("[v0] Live stats fetch failed:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch live statistics",
        error: error.message,
      },
      { status: 500 },
    )
  }
}
