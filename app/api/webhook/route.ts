import { type NextRequest, NextResponse } from "next/server"
import { Telegraf } from "telegraf"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "zuckabot-webhook-secret"

if (!BOT_TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is required")
}

const bot = new Telegraf(BOT_TOKEN!)

// Import bot handlers
import "../../../bot-handlers"

export async function POST(request: NextRequest) {
  try {
    const secretToken = request.headers.get("x-telegram-bot-api-secret-token")

    if (secretToken !== WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    // Process the update
    await bot.handleUpdate(body)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Webhook error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    status: "ZuckaBot webhook is running",
    timestamp: new Date().toISOString(),
  })
}
