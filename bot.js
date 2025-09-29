import { Telegraf } from "telegraf"
import fs from "fs/promises"
import path from "path"

let BotMarketing
try {
  const marketingModule = await import("./bot-marketing.js")
  BotMarketing = marketingModule.default
} catch (error) {
  console.error("Failed to load bot-marketing module:", error)
  process.exit(1)
}

// Bot configuration
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const ADMIN_IDS = process.env.ADMIN_IDS?.split(",").map((id) => Number.parseInt(id)) || []
const CHANNEL_ID = process.env.CHANNEL_ID
const GROUP_ID = process.env.GROUP_ID

if (!BOT_TOKEN) {
  console.error("❌ TELEGRAM_BOT_TOKEN is required")
  console.error("Please set your Telegram bot token in environment variables")
  process.exit(1)
}

console.log("✅ Bot token configured")
console.log(`📢 Channel ID: ${CHANNEL_ID || "Not set"}`)
console.log(`👥 Group ID: ${GROUP_ID || "Not set"}`)
console.log(`👑 Admin IDs: ${ADMIN_IDS.length > 0 ? ADMIN_IDS.join(", ") : "None"}`)

const bot = new Telegraf(BOT_TOKEN)

let marketing
try {
  marketing = new BotMarketing(bot)
  console.log("✅ Marketing system initialized")
} catch (error) {
  console.error("❌ Failed to initialize marketing system:", error)
  process.exit(1)
}

// Data storage
const DATA_DIR = "./data"
const STATS_FILE = path.join(DATA_DIR, "stats.json")
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json")
const USERS_FILE = path.join(DATA_DIR, "users.json")

// Initialize data directory
await fs.mkdir(DATA_DIR, { recursive: true })

// Default settings
const defaultSettings = {
  welcomeMessage: `🤖 Welcome to ZuckaBot Official! 🤖

🎉 You've joined the future of AI-powered cryptocurrency!

💰 INSTANT REWARD: Claim 1,500 ZUCKA Tokens ($75 Value)

🚀 How to Claim Your FREE Tokens:
1️⃣ Visit: www.zuckabot.xyz
2️⃣ Connect your wallet (MetaMask/Trust Wallet)
3️⃣ Complete social media tasks (2 minutes)
4️⃣ Initiate claim & wait 10 minutes
5️⃣ Finalize claim & receive tokens instantly!

📊 ZuckaBot Stats:
• 200M ZUCKA giveaway pool
• $0.05 projected launch price
• PancakeSwap listing: October 27th, 2025
• 32,000+ successful claims already!

🔗 Official Links:
• Website: www.zuckabot.xyz
• Twitter: @zuckabottoken
• Community: https://t.me/+7RoqrUrbdcY5ZDg0

⚡ Don't wait - claim your FREE $75 now!

Share this post and help others discover FREE money! Every share grows our community and strengthens ZUCKA before the PancakeSwap launch! 🚀`,
  autoModeration: {
    enabled: true,
    deleteSpam: true,
    deleteLinks: false,
    maxMessageLength: 1000,
    bannedWords: ["spam", "scam", "fake"],
  },
  announcements: {
    enabled: true,
    interval: 24 * 60 * 60 * 1000, // 24 hours
  },
}

// Load or create settings
let settings
try {
  const settingsData = await fs.readFile(SETTINGS_FILE, "utf8")
  settings = { ...defaultSettings, ...JSON.parse(settingsData) }
} catch {
  settings = defaultSettings
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2))
}

// Load or create stats
let stats
try {
  const statsData = await fs.readFile(STATS_FILE, "utf8")
  stats = JSON.parse(statsData)
} catch {
  stats = {
    totalMembers: 0,
    messagesProcessed: 0,
    spamBlocked: 0,
    welcomesSent: 0,
    lastUpdate: Date.now(),
  }
}

let users
try {
  const usersData = await fs.readFile(USERS_FILE, "utf8")
  users = JSON.parse(usersData)
} catch {
  users = {}
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

// Save stats function
async function saveStats() {
  stats.lastUpdate = Date.now()
  await fs.writeFile(STATS_FILE, JSON.stringify(stats, null, 2))
}

// Save settings function
async function saveSettings() {
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2))
}

async function saveUsers() {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

// Utility functions
function isAdmin(userId) {
  return ADMIN_IDS.includes(userId)
}

function logActivity(action, details = "") {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] ${action}: ${details}`)
}

function isNewUser(userId) {
  return !users[userId] || !users[userId].welcomed
}

async function markUserWelcomed(userId, username) {
  users[userId] = {
    ...users[userId],
    welcomed: true,
    firstSeen: users[userId]?.firstSeen || Date.now(),
    username: username,
    lastSeen: Date.now(),
  }
  await saveUsers()
}

// Error handling
bot.catch((err, ctx) => {
  console.error("Bot error:", err)
  logActivity("ERROR", `${err.message} - User: ${ctx.from?.id}`)
})

bot.start(async (ctx) => {
  const userId = ctx.from.id
  const username = ctx.from.username || ctx.from.first_name
  const isFirstTime = isNewUser(userId)

  console.log(`[v0] Start command from user ${userId} (${username}), first time: ${isFirstTime}`)

  // Send welcome message first
  await marketing.sendWelcomeMessage(ctx.chat.id, isFirstTime)
  console.log(`[v0] Welcome message sent to ${userId}`)

  // Send live statistics after 2 seconds
  setTimeout(async () => {
    try {
      const { getLiveContractStats } = await import("./bot-stats-updater.js")
      const contractStats = await getLiveContractStats()
      await marketing.sendLiveStatistics(ctx.chat.id, contractStats)
      console.log(`[v0] Live stats sent to ${userId}`)
    } catch (error) {
      console.error(`[v0] Failed to send live stats to ${userId}:`, error)
    }
  }, 2000)

  // Send bonus challenge after 4 seconds
  setTimeout(async () => {
    try {
      await marketing.sendBonusChallengeMessage(ctx.chat.id)
      console.log(`[v0] Bonus challenge sent to ${userId}`)
    } catch (error) {
      console.error(`[v0] Failed to send bonus challenge to ${userId}:`, error)
    }
  }, 4000)

  // Send promotional message for new users after 8 seconds
  if (isFirstTime) {
    setTimeout(async () => {
      try {
        console.log(`[v0] Sending promotional message to new user ${userId}`)
        await marketing.sendPromoToGroup(ctx.chat.id)
        console.log(`[v0] Promotional message sent to ${userId}`)
      } catch (error) {
        console.error(`[v0] Failed to send promotional message to ${userId}:`, error)
      }
    }, 8000)
  }

  await markUserWelcomed(userId, username)

  // Update stats
  stats.welcomesSent++
  if (isFirstTime) {
    stats.totalMembers++
  }
  await saveStats()

  logActivity("START_COMMAND", `User: ${userId} (${username}) - First time: ${isFirstTime}`)
})

bot.on("new_chat_members", async (ctx) => {
  const newMembers = ctx.message.new_chat_members

  for (const member of newMembers) {
    if (!member.is_bot) {
      const userId = member.id
      const username = member.username || member.first_name
      const isFirstTime = isNewUser(userId)

      console.log(`[v0] New member ${userId} (${username}) joined, first time: ${isFirstTime}`)

      await marketing.sendWelcomeMessage(ctx.chat.id, isFirstTime)
      console.log(`[v0] Welcome message sent to new member ${userId}`)

      setTimeout(async () => {
        try {
          const { getLiveContractStats } = await import("./bot-stats-updater.js")
          const contractStats = await getLiveContractStats()
          await marketing.sendLiveStatistics(ctx.chat.id, contractStats)
          console.log(`[v0] Live stats sent to new member ${userId}`)
        } catch (error) {
          console.error(`[v0] Failed to send live stats to new member ${userId}:`, error)
        }
      }, 2000)

      setTimeout(async () => {
        try {
          await marketing.sendBonusChallengeMessage(ctx.chat.id)
          console.log(`[v0] Bonus challenge sent to new member ${userId}`)
        } catch (error) {
          console.error(`[v0] Failed to send bonus challenge to new member ${userId}:`, error)
        }
      }, 4000)

      await markUserWelcomed(userId, username)

      // Update stats
      stats.welcomesSent++
      if (isFirstTime) {
        stats.totalMembers++
      }

      logActivity("NEW_MEMBER", `User: ${userId} (${username}) joined group`)
    }
  }

  await saveStats()
})

bot.on("message", async (ctx) => {
  if (ctx.from && !ctx.from.is_bot) {
    const userId = ctx.from.id
    const username = ctx.from.username || ctx.from.first_name
    const isFirstTime = isNewUser(userId)

    if (!isFirstTime && (!users[userId].lastWelcome || Date.now() - users[userId].lastWelcome > 2 * 60 * 60 * 1000)) {
      await marketing.sendWelcomeMessage(ctx.chat.id, false)
      users[userId].lastWelcome = Date.now()
      await saveUsers()

      console.log(`[v0] Returning user welcome sent to ${username}`)
    }

    // Update user activity
    users[userId] = {
      ...users[userId],
      lastSeen: Date.now(),
      username: username,
    }
    await saveUsers()

    stats.messagesProcessed++
    await saveStats()
  }
})

bot.command("links", (ctx) => {
  const linksMessage = `🔗 *ZuckaBot Official Links*

🌐 *Website & dApp:*
www.zuckabot.xyz

📱 *Telegram:*
📢 Channel: https://t.me/zuckabotofficial/1
💬 Group: https://t.me/+7RoqrUrbdcY5ZDg0

🐦 *Social Media:*
X (Twitter): https://x.com/zuckabottoken

🎯 *Quick Actions:*
• Claim tokens: www.zuckabot.xyz
• Join community: Use links above
• Get help: /help
• Check stats: /stats

*Stay connected for updates!* 🚀`

  ctx.replyWithMarkdown(linksMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
          { text: "💬 Join Group", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
        ],
        [
          { text: "🐦 Follow X", url: "https://x.com/zuckabottoken" },
          { text: "📢 Channel", url: "https://t.me/zuckabotofficial/1" },
        ],
      ],
    },
  })

  logActivity("LINKS_COMMAND", `User: ${ctx.from.id}`)
})

marketing.startPromoSchedule()

console.log("[v0] Starting promotional marketing system...")

bot.telegram
  .getMe()
  .then((botInfo) => {
    console.log(`🤖 Bot Info:`)
    console.log(`   Username: @${botInfo.username}`)
    console.log(`   ID: ${botInfo.id}`)
    console.log(`   Name: ${botInfo.first_name}`)
  })
  .catch((error) => {
    console.error("❌ Failed to get bot info:", error)
    console.error("This usually means the bot token is invalid")
  })

export { bot, settings, stats, users, saveStats, saveSettings, saveUsers, isAdmin, logActivity, CHANNEL_ID, GROUP_ID }
