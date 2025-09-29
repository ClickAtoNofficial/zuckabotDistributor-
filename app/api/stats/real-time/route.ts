import { NextResponse } from "next/server"
import { getRealTimeStatsManager } from "@/lib/real-time-stats"

export async function GET() {
  try {
    console.log("[v0] 📊 Real-time stats API called")

    const statsManager = getRealTimeStatsManager()
    const stats = await statsManager.refreshStats()

    if (!stats) {
      throw new Error("Failed to fetch stats from contract")
    }

    const connectionStatus = statsManager.getConnectionStatus()

    return NextResponse.json(
      {
        success: true,
        message: "Real-time giveaway statistics from blockchain",
        stats,
        connectionStatus,
        timestamp: Date.now(),
      },
      {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "X-Real-Time": "true",
        },
      },
    )
  } catch (error: any) {
    console.error("[v0] ❌ Real-time stats API error:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch real-time stats",
        error: error.message,
        timestamp: Date.now(),
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-cache",
        },
      },
    )
  }
}
