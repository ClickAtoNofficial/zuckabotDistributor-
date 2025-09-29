import { Telegraf } from "telegraf"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!
const CHANNEL_ID = process.env.CHANNEL_ID
const ADMIN_IDS = process.env.ADMIN_IDS?.split(",").map((id) => Number.parseInt(id)) || []

const bot = new Telegraf(BOT_TOKEN)

// Welcome new members
bot.on("chat_member", async (ctx) => {
  const { new_chat_member, old_chat_member } = ctx.update.chat_member

  if (new_chat_member.status === "member" && old_chat_member.status !== "member") {
    const welcomeMessage = `🎉 Welcome ${new_chat_member.user.first_name}!\n\n🚀 *200M ZUCKA Giveaway is LIVE!*\n💰 Claim your 1,500 ZUCKA tokens\n\n🔗 Visit: www.zuckabot.xyz\n\nUse /claim for step-by-step guide!`

    try {
      await ctx.reply(welcomeMessage, { parse_mode: "Markdown" })
    } catch (error) {
      console.error("Welcome message error:", error)
    }
  }
})

// Bot commands
bot.command("start", (ctx) => {
  const welcomeText = `🤖 *ZuckaBot Community Manager*\n\n🎯 *200M ZUCKA Pre-Launch Giveaway LIVE!*\n💰 Individual Reward: 1,500 ZUCKA ($75)\n\n🌐 *Visit:* www.zuckabot.xyz\n📱 *Claim Guide:* /claim\n📊 *Live Stats:* /stats\n\n*Powered by Binance Smart Chain* 🚀`

  ctx.replyWithMarkdown(welcomeText)
})

bot.command("claim", (ctx) => {
  const claimGuide = `📋 *How to Claim Your 1,500 ZUCKA:*\n\n1️⃣ Visit www.zuckabot.xyz\n2️⃣ Connect MetaMask wallet\n3️⃣ Complete social verification:\n   • Follow @ZuckaBot on Twitter\n   • Join our Telegram channel\n4️⃣ Click "Initiate Claim"\n5️⃣ Confirm transaction\n6️⃣ Receive 1,500 ZUCKA tokens!\n\n⚡ *Fast & Secure on BSC Network*\n💎 *Launch Price: $0.05 per ZUCKA*`

  ctx.replyWithMarkdown(claimGuide)
})

bot.command("stats", async (ctx) => {
  try {
    // Fetch live stats from your dApp
    const statsMessage = `📊 *Live Giveaway Statistics*\n\n🎯 Total Pool: 200,000,000 ZUCKA\n💰 Individual Reward: 1,500 ZUCKA\n🔥 Remaining: ~150,000,000 ZUCKA\n👥 Claims Processed: 33,333+\n\n⏰ *Claim before it's gone forever!*\n🔗 www.zuckabot.xyz`

    ctx.replyWithMarkdown(statsMessage)
  } catch (error) {
    ctx.reply("Stats temporarily unavailable. Try again in a moment!")
  }
})

export async function startPeriodicUpdates() {
  if (!CHANNEL_ID) return

  setInterval(
    async () => {
      try {
        const statsMessage = `📊 *Live Giveaway Update*

🎯 Total Pool: 200,000,000 ZUCKA
💰 Individual Reward: 1,500 ZUCKA  
🔥 Still Available: ~150M+ ZUCKA
👥 Active Claims: Growing Fast!

⚡ **Claim Now:** www.zuckabot.xyz
⏰ *Don't miss out - Limited time offer!*`

        await bot.telegram.sendMessage(CHANNEL_ID, statsMessage, {
          parse_mode: "Markdown",
        })
      } catch (error) {
        console.error("Periodic update error:", error)
      }
    },
    30 * 60 * 1000,
  ) // Every 30 minutes
}

export { bot }
