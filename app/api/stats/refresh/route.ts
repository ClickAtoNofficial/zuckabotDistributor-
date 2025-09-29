export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"

    // Set the update flag
    await fetch(`${baseUrl}/api/stats/check-update`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })

    const response = await fetch(`${baseUrl}/api/stats`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    })

    if (!response.ok) {
      throw new Error(`Stats API returned ${response.status}`)
    }

    const stats = await response.json()
    console.log("[v0] Stats refreshed successfully via webhook and update flag set")

    return Response.json({
      success: true,
      message: "Stats refreshed successfully",
      stats,
    })
  } catch (error) {
    console.error("[v0] Failed to refresh stats:", error)
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
