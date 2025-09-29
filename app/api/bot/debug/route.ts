import { NextResponse } from "next/server"

export async function GET() {
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
  const CHANNEL_ID = process.env.CHANNEL_ID

  return NextResponse.json({
    hasToken: !!BOT_TOKEN,
    tokenLength: BOT_TOKEN?.length || 0,
    hasChannelId: !!CHANNEL_ID,
    channelId: CHANNEL_ID,
    allEnvVars: Object.keys(process.env).filter((key) => key.includes("TELEGRAM") || key.includes("CHANNEL")),
  })
}
