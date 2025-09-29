import { NextResponse } from "next/server"

export async function GET() {
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN

  if (!BOT_TOKEN) {
    return NextResponse.json(
      {
        status: "error",
        message: "Bot token not configured",
      },
      { status: 500 },
    )
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getMe`)
    const botInfo = await response.json()

    if (botInfo.ok) {
      return NextResponse.json({
        status: "active",
        bot: botInfo.result,
        timestamp: new Date().toISOString(),
        webhook_url: `${process.env.VERCEL_URL || "localhost"}/api/webhook`,
      })
    } else {
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid bot token",
        },
        { status: 400 },
      )
    }
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: "Connection failed",
      },
      { status: 500 },
    )
  }
}
