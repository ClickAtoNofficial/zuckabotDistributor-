export const dynamic = "force-dynamic"

let hasWebhookUpdate = false
let lastUpdateTime = 0
let updateCount = 0
let updateSource = "unknown"
let consecutiveUpdates = 0

export async function GET() {
  const now = Date.now()

  if (now - lastUpdateTime > 90000) {
    hasWebhookUpdate = false
    consecutiveUpdates = 0
  }

  const result = hasWebhookUpdate

  if (hasWebhookUpdate) {
    console.log(
      `[v0] Webhook update flag checked (count: ${updateCount}, consecutive: ${consecutiveUpdates}, age: ${now - lastUpdateTime}ms, source: ${updateSource})`,
    )
  }

  return Response.json({
    hasUpdate: result,
    timestamp: now,
    updateCount,
    consecutiveUpdates,
    flagAge: now - lastUpdateTime,
    source: updateSource,
  })
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}))
    const source = body.source || "webhook"

    hasWebhookUpdate = true
    lastUpdateTime = Date.now()
    updateCount++
    updateSource = source
    consecutiveUpdates++

    console.log(
      `[v0] Webhook update flag set (count: ${updateCount}, consecutive: ${consecutiveUpdates}, source: ${source})`,
    )

    setTimeout(() => {
      hasWebhookUpdate = false
      consecutiveUpdates = 0
      console.log(`[v0] Webhook update flag auto-reset after 60s (count: ${updateCount}, source: ${source})`)
    }, 60000)

    return Response.json({
      success: true,
      message: "Update flag set",
      updateCount,
      consecutiveUpdates,
      source,
    })
  } catch (error) {
    console.error("[v0] Error setting update flag:", error)
    return Response.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}
