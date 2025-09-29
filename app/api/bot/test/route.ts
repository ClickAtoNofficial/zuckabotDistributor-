import { NextResponse } from "next/server"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHANNEL_ID = process.env.CHANNEL_ID

export async function GET() {
  if (!BOT_TOKEN || !CHANNEL_ID) {
    return NextResponse.json({ error: "Missing configuration" }, { status: 400 })
  }

  try {
    const welcomeMessage = `🤖 **Welcome to ZuckaBot Official!** 🤖

🎉 **You've joined the future of AI-powered cryptocurrency!**

💰 **INSTANT REWARD: Claim 1,500 ZUCKA Tokens ($75 Value)**

🚀 **How to Claim Your FREE Tokens:**
1️⃣ Visit: www.zuckabot.xyz
2️⃣ Connect your wallet (MetaMask/Trust Wallet)
3️⃣ Complete social media tasks (2 minutes)
4️⃣ Initiate claim & wait 10 minutes
5️⃣ Finalize claim & receive tokens instantly!

📊 **ZuckaBot Stats:**
• 200M ZUCKA giveaway pool
• $0.05 projected launch price
• PancakeSwap listing: October 15, 2025
• 32,000+ successful claims already!

🔗 **Official Links:**
• Website: www.zuckabot.xyz
• Twitter: @zuckabottoken
• Community: https://t.me/+7RoqrUrbdcY5ZDg0

⚡ **Don't wait - claim your FREE $75 now!**

*Share this post and help others discover FREE money! Every share grows our community and strengthens ZUCKA before the PancakeSwap launch!* 🚀`

    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHANNEL_ID,
        text: welcomeMessage,
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
              { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
            ],
            [
              { text: "🐦 Follow Twitter", url: "https://x.com/zuckabottoken" },
              { text: "📘 Like Facebook", url: "https://web.facebook.com/profile.php?id=61579580776149" },
            ],
            [
              {
                text: "📢 Share on X",
                url: "https://x.com/intent/tweet?text=🚀%20Just%20discovered%20ZuckaBot!%20Claiming%20FREE%201,500%20ZUCKA%20tokens%20($75)%20at%20www.zuckabot.xyz%20%23ZuckaBot%20%23FreeCrypto%20%23AI",
              },
            ],
          ],
        },
      }),
    })

    const result = await response.json()

    return NextResponse.json({
      success: response.ok,
      message: "Welcome message sent to channel",
      telegram_response: result,
      channel_id: CHANNEL_ID,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to send welcome message",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
