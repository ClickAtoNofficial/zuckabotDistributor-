import { type NextRequest, NextResponse } from "next/server"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "zuckabot-webhook-secret"

export async function POST(request: NextRequest) {
  try {
    if (!BOT_TOKEN) {
      return NextResponse.json({ error: "Bot token not configured" }, { status: 500 })
    }

    const { searchParams } = new URL(request.url)
    const domain = searchParams.get("domain") || "v0-remix-of-zuckabotdapp12-js.vercel.app"

    const webhookUrl = `https://${domain}/api/webhook`

    // Set webhook
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: WEBHOOK_SECRET,
        allowed_updates: ["message", "chat_member", "my_chat_member"],
      }),
    })

    const result = await response.json()

    if (result.ok) {
      // Send welcome message to channel
      if (process.env.CHANNEL_ID) {
        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: process.env.CHANNEL_ID,
            photo: `https://${domain}/assets/zucka-promo.jpg`,
            caption: `🚀 *ZuckaBot is now LIVE!*\n\n🎯 *200M ZUCKA Pre-Launch Giveaway*\n💰 Claim 1,500 ZUCKA ($75 value)\n\n🔗 Start: www.zuckabot.xyz\n\n*Bot Status: ✅ Active*`,
            parse_mode: "Markdown",
          }),
        })
      }

      return NextResponse.json({
        success: true,
        webhookUrl,
        message: "Bot setup complete! Check your channel for confirmation.",
      })
    } else {
      return NextResponse.json({ error: result.description }, { status: 400 })
    }
  } catch (error) {
    console.error("Setup error:", error)
    return NextResponse.json({ error: "Setup failed" }, { status: 500 })
  }
}
