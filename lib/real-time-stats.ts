import { ethers } from "ethers"
import { DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI } from "./web3"

// WebSocket RPC endpoints for real-time event listening
const WS_RPC_ENDPOINTS = [
  "wss://bsc-ws-node.nariox.org:443",
  "wss://bsc.publicnode.com",
  "wss://bsc-mainnet.nodereal.io/ws/v1/1659dfb40aa24bbb8153a677b98064d7",
]

// HTTP fallback endpoints
const HTTP_RPC_ENDPOINTS = [
  "https://rpc.ankr.com/bsc",
  "https://bsc-dataseed1.defibit.io/",
  "https://bsc-dataseed.binance.org/",
]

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
  source: string
}

type EventListener = (event: string, data: any) => void

class RealTimeStatsManager {
  private wsProvider: ethers.WebSocketProvider | null = null
  private httpProvider: ethers.JsonRpcProvider | null = null
  private contract: ethers.Contract | null = null
  private wsContract: ethers.Contract | null = null
  private listeners: EventListener[] = []
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 2000
  private isConnected = false
  private lastStats: StatsData | null = null
  private statsCache = new Map<string, any>()
  private eventBuffer: any[] = []
  private processingEvents = false

  constructor() {
    this.initializeConnections()
  }

  private async initializeConnections() {
    console.log("[v0] 🚀 Initializing real-time stats connections...")

    // Initialize HTTP provider first (always available)
    await this.initializeHttpProvider()

    // Then try WebSocket for real-time events
    await this.initializeWebSocketProvider()
  }

  private async initializeHttpProvider() {
    for (const endpoint of HTTP_RPC_ENDPOINTS) {
      try {
        console.log(`[v0] 🔗 Testing HTTP RPC: ${endpoint}`)
        const provider = new ethers.JsonRpcProvider(endpoint)
        const contract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, provider)

        // Test connection
        await Promise.race([
          contract.CLAIM_AMOUNT(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 5000)),
        ])

        this.httpProvider = provider
        this.contract = contract
        console.log(`[v0] ✅ HTTP provider connected: ${endpoint}`)
        break
      } catch (error) {
        console.log(`[v0] ❌ HTTP provider failed: ${endpoint}`, error.message)
        continue
      }
    }

    if (!this.httpProvider) {
      throw new Error("Failed to connect to any HTTP RPC endpoint")
    }
  }

  private async initializeWebSocketProvider() {
    for (const endpoint of WS_RPC_ENDPOINTS) {
      try {
        console.log(`[v0] 🔗 Testing WebSocket RPC: ${endpoint}`)
        const wsProvider = new ethers.WebSocketProvider(endpoint)
        const wsContract = new ethers.Contract(DISTRIBUTOR_ADDRESS, DISTRIBUTOR_ABI, wsProvider)

        // Test WebSocket connection
        await Promise.race([
          wsContract.CLAIM_AMOUNT(),
          new Promise((_, reject) => setTimeout(() => reject(new Error("WS Timeout")), 8000)),
        ])

        this.wsProvider = wsProvider
        this.wsContract = wsContract
        this.isConnected = true
        this.reconnectAttempts = 0

        console.log(`[v0] ✅ WebSocket provider connected: ${endpoint}`)

        // Setup event listeners
        this.setupEventListeners()

        // Setup connection monitoring
        this.setupConnectionMonitoring()

        break
      } catch (error) {
        console.log(`[v0] ❌ WebSocket provider failed: ${endpoint}`, error.message)
        continue
      }
    }

    if (!this.wsProvider) {
      console.log("[v0] ⚠️ No WebSocket connection available, using HTTP polling fallback")
      this.startPollingFallback()
    }
  }

  private setupEventListeners() {
    if (!this.wsContract) return

    console.log("[v0] 👂 Setting up real-time event listeners...")

    // Listen for ClaimFinalized events
    this.wsContract.on("ClaimFinalized", (user, zuckaAmount, bnbPaid, event) => {
      console.log("[v0] 🎯 ClaimFinalized event detected:", {
        user,
        zuckaAmount: ethers.formatUnits(zuckaAmount, 18),
        bnbPaid: ethers.formatEther(bnbPaid),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
      })

      this.bufferEvent({
        type: "ClaimFinalized",
        user,
        zuckaAmount,
        bnbPaid,
        event,
      })
    })

    // Listen for ClaimInitiated events
    this.wsContract.on("ClaimInitiated", (user, timestamp, event) => {
      console.log("[v0] 🎯 ClaimInitiated event detected:", {
        user,
        timestamp: timestamp.toString(),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
      })

      this.bufferEvent({
        type: "ClaimInitiated",
        user,
        timestamp,
        event,
      })
    })

    // Listen for Donated events (giveaways)
    this.wsContract.on("Donated", (user, bnbAmount, zuckaAmount, event) => {
      console.log("[v0] 🎯 Donated event detected:", {
        user,
        bnbAmount: ethers.formatEther(bnbAmount),
        zuckaAmount: ethers.formatUnits(zuckaAmount, 18),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
      })

      this.bufferEvent({
        type: "Donated",
        user,
        bnbAmount,
        zuckaAmount,
        event,
      })
    })

    console.log("[v0] ✅ Event listeners setup complete")
  }

  private bufferEvent(eventData: any) {
    this.eventBuffer.push({
      ...eventData,
      timestamp: Date.now(),
    })

    // Process events with debouncing
    if (!this.processingEvents) {
      this.processingEvents = true
      setTimeout(() => this.processEventBuffer(), 1000) // 1 second debounce
    }
  }

  private async processEventBuffer() {
    if (this.eventBuffer.length === 0) {
      this.processingEvents = false
      return
    }

    console.log(`[v0] 🔄 Processing ${this.eventBuffer.length} buffered events...`)

    const events = [...this.eventBuffer]
    this.eventBuffer = []

    try {
      // Fetch fresh stats from contract
      const freshStats = await this.fetchContractStats()

      if (freshStats) {
        // Check if stats actually changed
        const hasChanged =
          !this.lastStats ||
          this.lastStats.currentClaims !== freshStats.currentClaims ||
          this.lastStats.claimedTokens !== freshStats.claimedTokens ||
          this.lastStats.bnbCollected !== freshStats.bnbCollected

        if (hasChanged) {
          console.log("[v0] ✅ Stats updated from events:", {
            previousClaims: this.lastStats?.currentClaims || 0,
            newClaims: freshStats.currentClaims,
            previousTokens: this.lastStats?.claimedTokens || 0,
            newTokens: freshStats.claimedTokens,
          })

          this.lastStats = freshStats
          this.notifyListeners("statsUpdated", freshStats)

          // Dispatch browser events for compatibility
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("realTimeStatsUpdate", {
                detail: freshStats,
              }),
            )
          }
        } else {
          console.log("[v0] ⚠️ Events detected but stats unchanged - possible blockchain delay")
        }
      }

      // Process individual events
      for (const event of events) {
        this.notifyListeners("contractEvent", event)
      }
    } catch (error) {
      console.error("[v0] ❌ Error processing event buffer:", error)
    } finally {
      this.processingEvents = false

      // Check if more events arrived while processing
      if (this.eventBuffer.length > 0) {
        setTimeout(() => this.processEventBuffer(), 500)
      }
    }
  }

  private setupConnectionMonitoring() {
    if (!this.wsProvider) return

    this.wsProvider.websocket.on("close", () => {
      console.log("[v0] 🔌 WebSocket connection closed")
      this.isConnected = false
      this.attemptReconnection()
    })

    this.wsProvider.websocket.on("error", (error) => {
      console.error("[v0] ❌ WebSocket error:", error)
      this.isConnected = false
      this.attemptReconnection()
    })

    // Periodic connection health check
    setInterval(() => {
      if (this.wsProvider && this.isConnected) {
        this.wsProvider.getBlockNumber().catch(() => {
          console.log("[v0] 🔌 WebSocket health check failed")
          this.isConnected = false
          this.attemptReconnection()
        })
      }
    }, 30000) // Check every 30 seconds
  }

  private async attemptReconnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[v0] ❌ Max reconnection attempts reached, falling back to HTTP polling")
      this.startPollingFallback()
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)

    console.log(
      `[v0] 🔄 Attempting WebSocket reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms...`,
    )

    setTimeout(async () => {
      try {
        await this.initializeWebSocketProvider()
      } catch (error) {
        console.error("[v0] ❌ Reconnection failed:", error)
        this.attemptReconnection()
      }
    }, delay)
  }

  private startPollingFallback() {
    console.log("[v0] 🔄 Starting HTTP polling fallback...")

    const pollInterval = setInterval(async () => {
      try {
        const stats = await this.fetchContractStats()
        if (stats) {
          const hasChanged =
            !this.lastStats ||
            this.lastStats.currentClaims !== stats.currentClaims ||
            this.lastStats.claimedTokens !== stats.claimedTokens

          if (hasChanged) {
            console.log("[v0] 🔄 Stats updated via polling:", {
              previousClaims: this.lastStats?.currentClaims || 0,
              newClaims: stats.currentClaims,
            })

            this.lastStats = stats
            this.notifyListeners("statsUpdated", stats)

            if (typeof window !== "undefined") {
              window.dispatchEvent(
                new CustomEvent("realTimeStatsUpdate", {
                  detail: stats,
                }),
              )
            }
          }
        }
      } catch (error) {
        console.error("[v0] ❌ Polling error:", error)
      }
    }, 5000) // Poll every 5 seconds

    // Try to re-establish WebSocket connection periodically
    setInterval(async () => {
      if (!this.isConnected) {
        console.log("[v0] 🔄 Attempting to restore WebSocket connection...")
        this.reconnectAttempts = 0
        try {
          await this.initializeWebSocketProvider()
          if (this.isConnected) {
            clearInterval(pollInterval)
            console.log("[v0] ✅ WebSocket restored, stopping polling fallback")
          }
        } catch (error) {
          console.log("[v0] ⚠️ WebSocket restore failed, continuing with polling")
        }
      }
    }, 60000) // Try every minute
  }

  public async fetchContractStats(): Promise<StatsData | null> {
    if (!this.contract) {
      console.error("[v0] ❌ No contract connection available")
      return null
    }

    try {
      console.log("[v0] 📞 Fetching fresh contract stats...")

      const [claimAmount, totalClaimedTokens, totalDonatedBNB, requiredClaimWei] = await Promise.all([
        this.contract.CLAIM_AMOUNT(),
        this.contract.totalClaimedTokens(),
        this.contract.totalDonatedBNB(),
        this.contract.requiredClaimWei(),
      ])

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
        contractStatus: this.isConnected ? "LIVE (WebSocket)" : "LIVE (HTTP)",
        source: this.isConnected ? "websocket" : "http",
      }

      console.log("[v0] ✅ Contract stats fetched:", {
        currentClaims: stats.currentClaims,
        claimedTokens: stats.claimedTokens,
        source: stats.source,
      })

      return stats
    } catch (error) {
      console.error("[v0] ❌ Failed to fetch contract stats:", error)
      return null
    }
  }

  public addListener(listener: EventListener) {
    this.listeners.push(listener)
    console.log(`[v0] 👂 Added stats listener (total: ${this.listeners.length})`)
  }

  public removeListener(listener: EventListener) {
    const index = this.listeners.indexOf(listener)
    if (index > -1) {
      this.listeners.splice(index, 1)
      console.log(`[v0] 👋 Removed stats listener (total: ${this.listeners.length})`)
    }
  }

  private notifyListeners(event: string, data: any) {
    this.listeners.forEach((listener) => {
      try {
        listener(event, data)
      } catch (error) {
        console.error("[v0] ❌ Error in stats listener:", error)
      }
    })
  }

  public getCurrentStats(): StatsData | null {
    return this.lastStats
  }

  public async refreshStats(): Promise<StatsData | null> {
    console.log("[v0] 🔄 Force refreshing stats...")
    const stats = await this.fetchContractStats()
    if (stats) {
      this.lastStats = stats
      this.notifyListeners("statsUpdated", stats)
    }
    return stats
  }

  public getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      hasWebSocket: !!this.wsProvider,
      hasHttp: !!this.httpProvider,
      reconnectAttempts: this.reconnectAttempts,
    }
  }

  public destroy() {
    console.log("[v0] 🧹 Cleaning up real-time stats manager...")

    if (this.wsContract) {
      this.wsContract.removeAllListeners()
    }

    if (this.wsProvider) {
      this.wsProvider.destroy()
    }

    this.listeners = []
    this.eventBuffer = []
    this.isConnected = false
  }
}

let statsManager: RealTimeStatsManager | null = null

export function getRealTimeStatsManager(): RealTimeStatsManager {
  if (!statsManager) {
    statsManager = new RealTimeStatsManager()
  }
  return statsManager
}

export function destroyRealTimeStatsManager() {
  if (statsManager) {
    statsManager.destroy()
    statsManager = null
  }
}

export type { StatsData, EventListener }
