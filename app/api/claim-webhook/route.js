import { TelegramStatsUpdater } from "../../../telegram-stats-updater"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const statsUpdater = new TelegramStatsUpdater()

export async function POST(request) {
  try {
    const { userAddress, claimAmount, type, txHash, timestamp } = await request.json()

    if (!userAddress || !claimAmount || !type) {
      return Response.json({ error: "Missing required fields" }, { status: 400 })
    }

    console.log(`[v0] Claim webhook received: ${type} for ${userAddress} - ${claimAmount} ZUCKA`)

    if (type === "finalized") {
      console.log(`[v0] Processing finalized claim webhook for ${userAddress}`)

      const refreshStats = async (attempt = 1, maxAttempts = 8) => {
        try {
          const initialDelay = attempt === 1 ? 5000 : Math.min(2000 * attempt, 10000)
          if (attempt === 1) {
            console.log(`[v0] Waiting ${initialDelay}ms for blockchain state propagation...`)
            await new Promise((resolve) => setTimeout(resolve, initialDelay))
          }

          const cacheBuster = `force=true&finalized=true&t=${Date.now()}&attempt=${attempt}&user=${userAddress.slice(-6)}&verify=true`
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats?${cacheBuster}`,
            {
              headers: {
                "Cache-Control": "no-cache, no-store, must-revalidate",
                Pragma: "no-cache",
                "X-Webhook-Type": "finalized",
                "X-User-Address": userAddress,
                "X-Attempt": attempt.toString(),
                "X-Tx-Hash": txHash || "unknown",
              },
            },
          )

          if (response.ok) {
            const data = await response.json()
            if (data.success && data.stats) {
              console.log(`[v0] Fresh stats retrieved for finalized webhook (attempt ${attempt}):`, {
                claims: data.stats.currentClaims,
                tokens: data.stats.claimedTokens,
                responseTime: data.stats.responseTime,
                contractStatus: data.stats.contractStatus,
              })

              const expectedMinClaims = 1
              if (data.stats.currentClaims >= expectedMinClaims && data.stats.contractStatus === "LIVE") {
                console.log(`[v0] ✅ Stats verification passed - claims: ${data.stats.currentClaims}`)

                try {
                  await Promise.all([
                    fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/check-update`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                    }),
                    fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/refresh`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                    }),
                  ])
                  console.log("[v0] ✅ All refresh mechanisms triggered successfully")
                } catch (refreshError) {
                  console.error("[v0] ⚠️ Some refresh mechanisms failed:", refreshError)
                }

                return data.stats
              } else {
                console.log(
                  `[v0] ⚠️ Stats verification failed - claims: ${data.stats.currentClaims}, status: ${data.stats.contractStatus}`,
                )
                if (attempt < maxAttempts) {
                  throw new Error(`Stats verification failed - claims: ${data.stats.currentClaims}`)
                }
              }
            }
          }
          throw new Error(`Stats fetch failed: ${response.status}`)
        } catch (error) {
          console.log(`[v0] Stats refresh attempt ${attempt} failed:`, error.message)
          if (attempt < maxAttempts) {
            const delay = Math.min(3000 * Math.pow(1.5, attempt - 1), 15000)
            console.log(`[v0] Retrying stats refresh in ${delay}ms...`)
            await new Promise((resolve) => setTimeout(resolve, delay))
            return refreshStats(attempt + 1, maxAttempts)
          }
          throw error
        }
      }

      try {
        const freshStats = await refreshStats()
        await statsUpdater.onClaimFinalized(userAddress, claimAmount, freshStats)
        console.log(`[v0] ✅ Telegram stats updated for finalized claim: ${userAddress}`)

        const verificationDelays = [8000, 15000, 30000, 60000, 120000]
        verificationDelays.forEach((delay, index) => {
          setTimeout(async () => {
            try {
              console.log(`[v0] Verification refresh ${index + 1} for finalized claim (${delay}ms)`)
              await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/refresh`, {
                  method: "POST",
                }),
                fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/check-update`, {
                  method: "POST",
                }),
              ])
            } catch (verifyError) {
              console.log(`[v0] Verification refresh ${index + 1} failed:`, verifyError.message)
            }
          }, delay)
        })
      } catch (statsError) {
        console.error("[v0] Failed to fetch fresh stats for finalized webhook:", statsError)
        await statsUpdater.onClaimFinalized(userAddress, claimAmount)
      }

      try {
        console.log(`[v0] ✅ Claim finalized webhook processed successfully`)
      } catch (broadcastError) {
        console.error("[v0] Failed to broadcast stats update:", broadcastError)
      }
    } else if (type === "initiated") {
      console.log(`[v0] Processing initiated claim webhook for ${userAddress}`)

      const refreshInitiatedStats = async (attempt = 1, maxAttempts = 5) => {
        try {
          const delay = attempt === 1 ? 2000 : 1000 * attempt
          if (attempt === 1) {
            await new Promise((resolve) => setTimeout(resolve, delay))
          }

          const cacheBuster = `initiated=true&t=${Date.now()}&attempt=${attempt}&user=${userAddress.slice(-6)}`
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats?${cacheBuster}`,
            {
              headers: {
                "Cache-Control": "no-cache, no-store, must-revalidate",
                Pragma: "no-cache",
                "X-Webhook-Type": "initiated",
                "X-User-Address": userAddress,
                "X-Attempt": attempt.toString(),
              },
            },
          )

          if (response.ok) {
            const data = await response.json()
            if (data.success && data.stats) {
              console.log(`[v0] Stats updated for initiated claim (attempt ${attempt}):`, {
                claims: data.stats.currentClaims,
                pendingClaims: "tracking initiated",
                responseTime: data.stats.responseTime,
              })

              try {
                await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/check-update`, {
                  method: "POST",
                })
                console.log("[v0] Stats update flag set for initiated claim")
              } catch (refreshError) {
                console.error("[v0] Stats update flag failed:", refreshError)
              }

              return data.stats
            }
          }
          throw new Error(`Initiated stats fetch failed: ${response.status}`)
        } catch (error) {
          console.log(`[v0] Initiated stats refresh attempt ${attempt} failed:`, error.message)
          if (attempt < maxAttempts) {
            const delay = 2000 * attempt
            console.log(`[v0] Retrying initiated stats refresh in ${delay}ms...`)
            await new Promise((resolve) => setTimeout(resolve, delay))
            return refreshInitiatedStats(attempt + 1, maxAttempts)
          }
          throw error
        }
      }

      try {
        const initiatedStats = await refreshInitiatedStats()
        await statsUpdater.sendInitiatedClaimUpdate(userAddress, claimAmount, initiatedStats)

        const followUpDelays = [10000, 30000]
        followUpDelays.forEach((delay, index) => {
          setTimeout(async () => {
            try {
              console.log(`[v0] Follow-up refresh ${index + 1} for initiated claim`)
              await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats/check-update`, {
                method: "POST",
              })
            } catch (followUpError) {
              console.log(`[v0] Follow-up refresh ${index + 1} failed:`, followUpError.message)
            }
          }, delay)
        })
      } catch (error) {
        console.error("[v0] Failed to send initiated claim update:", error)
      }
    }

    return Response.json({
      success: true,
      processed: type,
      userAddress,
      claimAmount,
      timestamp: new Date().toISOString(),
      txHash: txHash || null,
      webhookVersion: "4.0",
      processingTime: Date.now(),
      refreshStrategy: type === "finalized" ? "enhanced-blockchain-verification" : "optimized-initiated",
    })
  } catch (error) {
    console.error("[v0] Claim webhook error:", error)
    return Response.json(
      {
        error: "Internal server error",
        details: error.message,
        timestamp: new Date().toISOString(),
        webhookVersion: "4.0",
        errorType: error.name || "UnknownError",
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  return Response.json({
    status: "healthy",
    service: "claim-webhook",
    timestamp: new Date().toISOString(),
    version: "2.0",
  })
}
