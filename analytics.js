import { bot, logActivity, isAdmin } from "./bot.js"
import fs from "fs/promises"
import path from "path"

const ANALYTICS_FILE = path.join("./data", "analytics.json")

// Enhanced analytics data structure
let analytics = {
  daily: {},
  hourly: {},
  commands: {},
  users: {},
  messages: {
    total: 0,
    today: 0,
    thisHour: 0,
  },
}

// Load analytics data
try {
  const analyticsData = await fs.readFile(ANALYTICS_FILE, "utf8")
  analytics = { ...analytics, ...JSON.parse(analyticsData) }
} catch {
  // File doesn't exist, use default
}

// Save analytics function
async function saveAnalytics() {
  await fs.writeFile(ANALYTICS_FILE, JSON.stringify(analytics, null, 2))
}

// Get current date/hour keys
function getDateKey() {
  return new Date().toISOString().split("T")[0] // YYYY-MM-DD
}

function getHourKey() {
  const now = new Date()
  return `${getDateKey()}-${now.getHours().toString().padStart(2, "0")}` // YYYY-MM-DD-HH
}

// Track message analytics
bot.use(async (ctx, next) => {
  if (ctx.message) {
    const dateKey = getDateKey()
    const hourKey = getHourKey()
    const userId = ctx.from?.id

    // Update daily stats
    if (!analytics.daily[dateKey]) {
      analytics.daily[dateKey] = { messages: 0, users: new Set(), commands: 0 }
    }
    analytics.daily[dateKey].messages++

    // Update hourly stats
    if (!analytics.hourly[hourKey]) {
      analytics.hourly[hourKey] = { messages: 0, users: new Set(), commands: 0 }
    }
    analytics.hourly[hourKey].messages++

    // Track unique users
    if (userId) {
      analytics.daily[dateKey].users.add(userId)
      analytics.hourly[hourKey].users.add(userId)

      // User activity tracking
      if (!analytics.users[userId]) {
        analytics.users[userId] = {
          messages: 0,
          commands: 0,
          firstSeen: Date.now(),
          lastSeen: Date.now(),
        }
      }
      analytics.users[userId].messages++
      analytics.users[userId].lastSeen = Date.now()
    }

    // Track commands
    if (ctx.message.text?.startsWith("/")) {
      const command = ctx.message.text.split(" ")[0].substring(1)
      analytics.commands[command] = (analytics.commands[command] || 0) + 1
      analytics.daily[dateKey].commands++
      analytics.hourly[hourKey].commands++

      if (userId) {
        analytics.users[userId].commands++
      }
    }

    // Update totals
    analytics.messages.total++
    analytics.messages.today = analytics.daily[dateKey]?.messages || 0
    analytics.messages.thisHour = analytics.hourly[hourKey]?.messages || 0

    // Save analytics periodically (every 10 messages)
    if (analytics.messages.total % 10 === 0) {
      await saveAnalytics()
    }
  }

  return next()
})

// Analytics command for admins
bot.command("analytics", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const dateKey = getDateKey()
  const hourKey = getHourKey()

  // Get top commands
  const topCommands = Object.entries(analytics.commands)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cmd, count]) => `• /${cmd}: ${count}`)
    .join("\n")

  // Get active users count
  const activeUsersToday = analytics.daily[dateKey]?.users?.size || 0
  const activeUsersThisHour = analytics.hourly[hourKey]?.users?.size || 0

  const analyticsText = `
📈 *Detailed Analytics*

📊 **Message Statistics:**
• Total Messages: ${analytics.messages.total}
• Today: ${analytics.messages.today}
• This Hour: ${analytics.messages.thisHour}

👥 **User Activity:**
• Active Today: ${activeUsersToday}
• Active This Hour: ${activeUsersThisHour}
• Total Users Tracked: ${Object.keys(analytics.users).length}

🎯 **Top Commands:**
${topCommands || "• No commands used yet"}

📅 **Daily Commands:** ${analytics.daily[dateKey]?.commands || 0}
⏰ **Hourly Commands:** ${analytics.hourly[hourKey]?.commands || 0}
  `

  ctx.replyWithMarkdown(analyticsText)
  logActivity("ANALYTICS_COMMAND", `Admin: ${ctx.from.id}`)
})

// Export analytics for external use
bot.command("export", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  try {
    // Convert Sets to Arrays for JSON serialization
    const exportData = {
      ...analytics,
      daily: Object.fromEntries(
        Object.entries(analytics.daily).map(([key, value]) => [
          key,
          { ...value, users: Array.from(value.users || []) },
        ]),
      ),
      hourly: Object.fromEntries(
        Object.entries(analytics.hourly).map(([key, value]) => [
          key,
          { ...value, users: Array.from(value.users || []) },
        ]),
      ),
    }

    const exportJson = JSON.stringify(exportData, null, 2)

    // Send as document
    await ctx.replyWithDocument(
      {
        source: Buffer.from(exportJson),
        filename: `zuckabot-analytics-${getDateKey()}.json`,
      },
      {
        caption: "📊 Analytics data exported successfully!",
      },
    )

    logActivity("ANALYTICS_EXPORT", `Admin: ${ctx.from.id}`)
  } catch (error) {
    ctx.reply("❌ Failed to export analytics data.")
    logActivity("EXPORT_ERROR", error.message)
  }
})

// Cleanup old analytics data (keep last 30 days)
setInterval(
  async () => {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const cutoffDate = thirtyDaysAgo.toISOString().split("T")[0]

    // Clean daily data
    for (const dateKey in analytics.daily) {
      if (dateKey < cutoffDate) {
        delete analytics.daily[dateKey]
      }
    }

    // Clean hourly data (keep last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const cutoffHour = sevenDaysAgo.toISOString().split("T")[0]

    for (const hourKey in analytics.hourly) {
      if (hourKey.split("-").slice(0, 3).join("-") < cutoffHour) {
        delete analytics.hourly[hourKey]
      }
    }

    await saveAnalytics()
    logActivity("ANALYTICS_CLEANUP", "Old data cleaned up")
  },
  24 * 60 * 60 * 1000,
) // Run daily

export { analytics, saveAnalytics }
