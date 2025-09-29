import { Telegraf } from "telegraf"
import fs from "fs/promises"
import path from "path"

// Bot configuration
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const ADMIN_IDS = process.env.ADMIN_IDS?.split(",").map((id) => Number.parseInt(id)) || []
const CHANNEL_ID = process.env.CHANNEL_ID
const GROUP_ID = process.env.GROUP_ID

if (!BOT_TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is required")
  process.exit(1)
}

const bot = new Telegraf(BOT_TOKEN)

// Data storage
const DATA_DIR = "./data"
const STATS_FILE = path.join(DATA_DIR, "stats.json")
const USERS_FILE = path.join(DATA_DIR, "users.json")

// Initialize data directory
await fs.mkdir(DATA_DIR, { recursive: true })

// Load or create users
let users
try {
  const usersData = await fs.readFile(USERS_FILE, "utf8")
  users = JSON.parse(usersData)
} catch {
  users = {}
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

async function saveUsers() {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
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

class NewBotMarketing {
  constructor(bot) {
    this.bot = bot
    this.channelId = process.env.CHANNEL_ID
    this.groupId = process.env.GROUP_ID
    console.log("[v0] NEW BOT MARKETING: System DISABLED to prevent duplicates")
  }

  async sendWelcomeMessage(chatId, isFirstTime = false) {
    console.log("[v0] NEW BOT: Welcome message DISABLED")
    return
  }

  async sendLiveStatistics(chatId, contractStats) {
    console.log("[v0] NEW BOT: Statistics DISABLED")
    return
  }

  async sendPromoMessage() {
    console.log("[v0] NEW BOT: Promo message DISABLED")
    return
  }

  startPromoSchedule() {
    console.log("[v0] NEW BOT: Promo schedule DISABLED")
    return
  }
}

const marketing = new NewBotMarketing(bot)

bot.start(async (ctx) => {
  const userId = ctx.from.id
  const username = ctx.from.username || ctx.from.first_name
  const isFirstTime = isNewUser(userId)

  console.log(`[v0] NEW BOT: /start command from ${username} (${userId}) - First time: ${isFirstTime}`)

  // 1. Send welcome message FIRST
  await marketing.sendWelcomeMessage(ctx.chat.id, isFirstTime)

  // 2. Send live stats after 2 seconds
  setTimeout(async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/stats`)
      const data = await response.json()
      if (data.success && data.stats) {
        await marketing.sendLiveStatistics(ctx.chat.id, data.stats)
        console.log("[v0] NEW BOT: Live stats sent after welcome message")
      }
    } catch (error) {
      console.error("NEW BOT: Failed to get contract stats:", error)
    }
  }, 2000)

  // 3. Send promotional message after 5 seconds (only for new users)
  if (isFirstTime) {
    setTimeout(() => {
      console.log("[v0] NEW BOT: Sending promotional message for new user")
      marketing.sendPromoMessage()
    }, 5000)
  }

  await markUserWelcomed(userId, username)
})

bot.on("new_chat_members", async (ctx) => {
  const newMembers = ctx.message.new_chat_members

  for (const member of newMembers) {
    if (!member.is_bot) {
      const userId = member.id
      const username = member.username || member.first_name
      const isFirstTime = isNewUser(userId)

      console.log(`[v0] NEW BOT: New member ${username} (${userId}) joined`)

      // 1. Send welcome message FIRST
      await marketing.sendWelcomeMessage(ctx.chat.id, isFirstTime)

      // 2. Send live stats after 2 seconds
      setTimeout(async () => {
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/stats`)
          const data = await response.json()
          if (data.success && data.stats) {
            await marketing.sendLiveStatistics(ctx.chat.id, data.stats)
            console.log("[v0] NEW BOT: Live stats sent after welcome message for new member")
          }
        } catch (error) {
          console.error("NEW BOT: Failed to get contract stats:", error)
        }
      }, 2000)

      await markUserWelcomed(userId, username)
    }
  }
})

bot.on("message", async (ctx) => {
  if (ctx.from && !ctx.from.is_bot) {
    const userId = ctx.from.id
    const username = ctx.from.username || ctx.from.first_name

    // Update user activity
    users[userId] = {
      ...users[userId],
      lastSeen: Date.now(),
      username: username,
    }
    await saveUsers()
  }
})

bot.command("links", (ctx) => {
  const linksMessage = `🔗 ZuckaBot Official Links

🌐 Website & dApp:
www.zuckabot.xyz

📱 Telegram:
📢 Channel: https://t.me/zuckabotofficial/1
💬 Group: https://t.me/+7RoqrUrbdcY5ZDg0

🐦 Social Media:
X (Twitter): https://x.com/zuckabottoken

🎯 Quick Actions:
• Claim tokens: www.zuckabot.xyz
• Join community: Use links above
• Get help: /help
• Check stats: /stats

Stay connected for updates! 🚀`

  ctx.reply(linksMessage, {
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
})

// Start promotional schedule
marketing.startPromoSchedule()

// Error handling
bot.catch((err, ctx) => {
  console.error("NEW BOT ERROR:", err)
})

console.log("[v0] NEW BOT SYSTEM: Starting completely new bot with fixed message order...")

export { bot }
