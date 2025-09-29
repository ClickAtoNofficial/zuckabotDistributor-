import { NextResponse } from "next/server"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHANNEL_ID = process.env.CHANNEL_ID

export async function GET() {
  console.log("[v0] Welcome route called")

  console.log("[v0] Environment check:", {
    hasToken: !!BOT_TOKEN,
    tokenStart: BOT_TOKEN?.substring(0, 10),
    channelId: CHANNEL_ID,
  })

  if (!BOT_TOKEN || !CHANNEL_ID) {
    console.log("[v0] Missing configuration:", { BOT_TOKEN: !!BOT_TOKEN, CHANNEL_ID: !!CHANNEL_ID })
    return NextResponse.json(
      {
        error: "Missing bot configuration",
        debug: {
          hasToken: !!BOT_TOKEN,
          hasChannelId: !!CHANNEL_ID,
          channelId: CHANNEL_ID,
        },
      },
      { status: 400 },
    )
  }

  try {
    console.log("[v0] Sending welcome message to channel:", CHANNEL_ID)

    const welcomeMessage = `🎉 *ZuckaBot Community Manager is LIVE!*

🚀 **200M ZUCKA Pre-Launch Giveaway ACTIVE**
💰 Individual Reward: 1,500 ZUCKA ($75)
⏰ Limited Time - Claim before it's gone forever!

📊 **Live Statistics Available**
🌐 **Visit:** www.zuckabot.xyz
📱 **Bot Commands:**
• /start - Get started
• /claim - Step-by-step claim guide  
• /stats - Live giveaway statistics

*Powered by Binance Smart Chain* 🚀`

    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHANNEL_ID, // Use CHANNEL_ID directly
        text: welcomeMessage,
        parse_mode: "Markdown",
      }),
    })

    const result = await response.json()
    console.log("[v0] Telegram API response:", result)

    if (!response.ok) {
      throw new Error(`Telegram API error: ${result.description || "Unknown error"}`)
    }

    console.log("[v0] Welcome message sent successfully")
    return NextResponse.json({
      success: true,
      message: "Welcome message sent to channel",
      channel: CHANNEL_ID,
      telegram_response: result,
    })
  } catch (error) {
    console.error("[v0] Welcome message error:", error)
    return NextResponse.json(
      {
        error: "Failed to send welcome message",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST() {
  return GET()
}
