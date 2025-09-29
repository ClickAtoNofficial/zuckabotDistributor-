import { NextResponse } from "next/server"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHANNEL_ID = process.env.CHANNEL_ID

export async function GET() {
  console.log("[v0] Bot stats API route DISABLED to prevent duplicates")

  return NextResponse.json(
    {
      success: false,
      message: "This stats route is disabled to prevent duplicate messages",
    },
    { status: 503 },
  )
}
