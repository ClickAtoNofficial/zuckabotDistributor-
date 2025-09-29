const TelegramBot = require("node-telegram-bot-api")
const fs = require("fs")
const path = require("path")

// Bot configuration
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHANNEL_ID = process.env.CHANNEL_ID
const GROUP_ID = process.env.GROUP_ID
const ADMIN_IDS = process.env.ADMIN_IDS ? process.env.ADMIN_IDS.split(",") : []

if (!BOT_TOKEN || !CHANNEL_ID) {
  console.error("❌ Missing required environment variables: TELEGRAM_BOT_TOKEN, CHANNEL_ID")
  process.exit(1)
}

// Create bot instance
const bot = new TelegramBot(BOT_TOKEN, { polling: true })

// Bot state
const botStartTime = Date.now()
let promoMessageCount = 0
let statsMessageCount = 0

// Promotional messages (text only with emojis)
const PROMO_MESSAGES = [
  `🚀 **ZUCKA TOKEN GIVEAWAY IS LIVE!** 🚀

💰 **200,000,000 ZUCKA** tokens up for grabs!
💎 **1,500 ZUCKA per claim** (worth $75!)
⚡ **INSTANT** smart contract transfers!

🔥 **Don't miss out on this LIMITED opportunity!**

👉 **Claim now:** www.zuckabot.xyz

#ZUCKA #Crypto #Giveaway #BSC #DeFi`,

  `⏰ **TIME IS RUNNING OUT!** ⏰

🎯 **ZUCKA GIVEAWAY** - Get your share NOW!
💸 **FREE 1,500 ZUCKA** tokens waiting for you!
🚀 **Smart contract verified** and ready!

✅ **Simple 3-step process:**
1️⃣ Complete social verification
2️⃣ Connect your wallet
3️⃣ Claim instantly!

🔗 **Start here:** www.zuckabot.xyz

#ZuckaBot #FreeCrypto #BSC #Airdrop`,

  `🔥 **VIRAL ALERT: ZUCKA GIVEAWAY!** 🔥

💥 **200 MILLION tokens** being distributed!
💰 **$75 worth** of ZUCKA per person!
⚡ **ZERO fees** - completely FREE!

🌟 **Why ZUCKA?**
• PancakeSwap launch coming soon
• Strong community backing
• Verified smart contract
• Instant token transfers

👆 **Claim your tokens:** www.zuckabot.xyz

#ZUCKA #BSC #Giveaway #PancakeSwap`,

  `🎉 **LAST CHANCE ALERT!** 🎉

⚠️ **ZUCKA tokens** are being claimed FAST!
💎 **1,500 ZUCKA** = **$75 value**
🚀 **Smart contract** handles everything automatically!

✨ **What you get:**
• Instant token transfer
• No hidden fees
• Verified by blockchain
• Ready for PancakeSwap

🏃‍♂️ **Don't wait - claim NOW:** www.zuckabot.xyz

#ZuckaToken #Crypto #FreeMoney #BSC`,
]

// Welcome message
const WELCOME_MESSAGE = `🤖 **Welcome to ZuckaBot Official!** 🤖

🎉 You've joined the **OFFICIAL ZUCKA TOKEN** community!

🚀 **What's happening:**
• **200,000,000 ZUCKA** token giveaway is LIVE
• **1,500 ZUCKA** per verified user (worth $75!)
• **Smart contract** powered distribution
• **PancakeSwap launch** coming soon

✅ **Get your FREE tokens:**
👉 **www.zuckabot.xyz**

Stay tuned for live statistics and updates! 📊`

// Fetch live stats from smart contract
async function fetchLiveStats() {
  try {
    console.log("[NEW-BOT] Fetching live stats from smart contract...")

    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/stats`, {
      method: "GET",
      headers: {
        "Cache-Control": "no-cache",
        "User-Agent": "ZuckaBot/1.0",
      },
      timeout: 5000,
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()

    if (data.success && data.stats) {
      console.log("[NEW-BOT] Live stats fetched successfully")
      return data.stats
    } else {
      throw new Error("Invalid stats response format")
    }
  } catch (error) {
    console.error("[NEW-BOT] Failed to fetch live stats:", error)
    // Return fallback stats
    return {
      totalPool: 200000000,
      claimedTokens: 45000,
      currentClaims: 30,
      individualReward: 1500,
      isActive: true,
      remainingTokens: 199955000,
      remainingClaims: 133303,
      percentageClaimed: "0.02",
    }
  }
}

// Format stats message
function formatStatsMessage(stats) {
  const timestamp = new Date().toLocaleString("en-US", {
    timeZone: "UTC",
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  })

  return `📊 **LIVE GIVEAWAY STATISTICS**

🎯 **Total Pool:** ${stats.totalPool.toLocaleString()} ZUCKA
💰 **Claimed:** ${stats.claimedTokens.toLocaleString()} ZUCKA (${stats.percentageClaimed}%)
🔥 **Remaining:** ${stats.remainingTokens.toLocaleString()} ZUCKA
👥 **Claims Made:** ${stats.currentClaims.toLocaleString()}
⚡ **Claims Left:** ${stats.remainingClaims?.toLocaleString() || "N/A"}

💎 **Individual Reward:** ${stats.individualReward.toLocaleString()} ZUCKA ($75)
⭕ **Status:** ${stats.isActive ? "🟢 ACTIVE" : "🔴 ENDED"}

🚀 **Claim Now:** www.zuckabot.xyz

**Updated:** ${timestamp}`
}

// Send message to channel
async function sendToChannel(message, options = {}) {
  try {
    console.log("[NEW-BOT] Sending message to channel...")

    const result = await bot.sendMessage(CHANNEL_ID, message, {
      parse_mode: "Markdown",
      disable_web_page_preview: true,
      ...options,
    })

    console.log("[NEW-BOT] Message sent successfully to channel")
    return result
  } catch (error) {
    console.error("[NEW-BOT] Failed to send message to channel:", error)
    throw error
  }
}

// Send welcome message
async function sendWelcomeMessage() {
  try {
    console.log("[NEW-BOT] Sending welcome message...")
    await sendToChannel(WELCOME_MESSAGE)
    console.log("[NEW-BOT] Welcome message sent successfully")
  } catch (error) {
    console.error("[NEW-BOT] Failed to send welcome message:", error)
  }
}

// Send live statistics
async function sendLiveStatistics() {
  try {
    console.log("[NEW-BOT] Sending live statistics...")

    const stats = await fetchLiveStats()
    const statsMessage = formatStatsMessage(stats)

    await sendToChannel(statsMessage)
    statsMessageCount++

    console.log("[NEW-BOT] Live statistics sent successfully")
  } catch (error) {
    console.error("[NEW-BOT] Failed to send live statistics:", error)
  }
}

// Send promotional message
async function sendPromotionalMessage() {
  try {
    console.log("[NEW-BOT] Sending promotional message...")

    const randomMessage = PROMO_MESSAGES[Math.floor(Math.random() * PROMO_MESSAGES.length)]

    await sendToChannel(randomMessage)
    promoMessageCount++

    console.log(`[NEW-BOT] Promotional message sent successfully (${promoMessageCount} total)`)
  } catch (error) {
    console.error("[NEW-BOT] Failed to send promotional message:", error)
  }
}

// Bot startup sequence
async function startBot() {
  console.log("🤖 [NEW-BOT] Bot system DISABLED to prevent duplicate messages")
  // This entire bot system is disabled to prevent conflicts
  return
}

// Handle bot errors
bot.on("error", (error) => {
  console.error("[NEW-BOT] Bot error:", error)
})

bot.on("polling_error", (error) => {
  console.error("[NEW-BOT] Polling error:", error)
})

// Handle process termination
process.on("SIGINT", () => {
  console.log("[NEW-BOT] Shutting down bot...")
  bot.stopPolling()
  process.exit(0)
})

process.on("SIGTERM", () => {
  console.log("[NEW-BOT] Shutting down bot...")
  bot.stopPolling()
  process.exit(0)
})

// Start the bot
startBot()

module.exports = { bot, sendWelcomeMessage, sendLiveStatistics, sendPromotionalMessage }
