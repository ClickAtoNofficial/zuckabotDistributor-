import { NextResponse } from "next/server"
import { ethers } from "ethers"

const DISTRIBUTOR_ADDRESS = "0xec222Dba73C17877773E411D15904bf205FbA149"

const DISTRIBUTOR_ABI = [
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "user", type: "address" },
      { indexed: false, internalType: "uint256", name: "zuckaAmount", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "bnbPaid", type: "uint256" },
    ],
    name: "ClaimFinalized",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "user", type: "address" },
      { indexed: false, internalType: "uint256", name: "bnbAmount", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "zuckaAmount", type: "uint256" },
    ],
    name: "Donated",
    type: "event",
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
    console.log(`[v0] Fetching recent claims from smart contract events...`)

    const provider = await getProvider()
    const contract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, provider)

    // Get current block number
    const currentBlock = await provider.getBlockNumber()
    const fromBlock = Math.max(currentBlock - 10000, 0) // Last ~10k blocks (~8 hours on BSC)

    const [claimEvents, giveawayEvents] = await Promise.all([
      contract.queryFilter("ClaimFinalized", fromBlock, currentBlock),
      contract.queryFilter("Donated", fromBlock, currentBlock),
    ])

    const recentClaims = []

    // Process claim events
    for (const event of claimEvents.slice(-10)) {
      // Last 10 claims
      const block = await provider.getBlock(event.blockNumber)
      recentClaims.push({
        type: "claim",
        user: event.args[0],
        amount: Number(ethers.formatUnits(event.args[1], 18)),
        bnbPaid: Number(ethers.formatEther(event.args[2])),
        timestamp: block.timestamp * 1000,
        txHash: event.transactionHash,
        blockNumber: event.blockNumber,
      })
    }

    // Process giveaway events
    for (const event of giveawayEvents.slice(-10)) {
      // Last 10 giveaways
      const block = await provider.getBlock(event.blockNumber)
      recentClaims.push({
        type: "giveaway",
        user: event.args[0],
        amount: Number(ethers.formatUnits(event.args[2], 18)),
        bnbPaid: Number(ethers.formatEther(event.args[1])),
        timestamp: block.timestamp * 1000,
        txHash: event.transactionHash,
        blockNumber: event.blockNumber,
      })
    }

    // Sort by timestamp (newest first) and take top 5
    const sortedClaims = recentClaims
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5)
      .map((claim) => ({
        ...claim,
        userDisplay: `${claim.user.slice(0, 6)}...${claim.user.slice(-4)}`,
        timeAgo: getTimeAgo(claim.timestamp),
      }))

    console.log(`[v0] Found ${sortedClaims.length} recent claims`)

    const response = NextResponse.json({
      success: true,
      claims: sortedClaims,
      totalEvents: claimEvents.length + giveawayEvents.length,
      lastUpdated: new Date().toISOString(),
    })

    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
    response.headers.set("Pragma", "no-cache")
    response.headers.set("Expires", "0")

    return response
  } catch (error: any) {
    console.error(`[v0] Failed to fetch recent claims:`, error)

    return NextResponse.json({
      success: false,
      claims: [], // Empty array instead of mock data with fake 5000 ZUCKA
      error: error.message,
      fallback: true,
    })
  }
}

function getTimeAgo(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (days > 0) return `${days} day${days > 1 ? "s" : ""} ago`
  if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`
  return "Just now"
}
