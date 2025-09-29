import { bot, settings, stats, saveStats, isAdmin, logActivity } from "./bot.js"

class GroupModerator {
  constructor() {
    this.spamTracker = new Map()
    this.warningTracker = new Map()
    this.bannedWords = [
      "spam",
      "scam",
      "fake",
      "rug",
      "dump",
      "sell now",
      "quick money",
      "guaranteed profit",
      "ponzi",
      "pyramid",
      "get rich quick",
      "investment opportunity",
      "double your money",
      "risk free",
      "insider info",
    ]
    this.suspiciousPatterns = [
      /t\.me\/[a-zA-Z0-9_]+/g, // Telegram links
      /discord\.gg\/[a-zA-Z0-9]+/g, // Discord invites
      /bit\.ly\/[a-zA-Z0-9]+/g, // Shortened URLs
      /tinyurl\.com\/[a-zA-Z0-9]+/g, // Shortened URLs
      /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, // IP addresses
    ]
  }

  // Check if message contains spam
  isSpam(message, userId) {
    const lowerMessage = message.toLowerCase()

    // Check banned words
    for (const word of this.bannedWords) {
      if (lowerMessage.includes(word)) {
        return { isSpam: true, reason: `Contains banned word: ${word}` }
      }
    }

    // Check suspicious patterns
    for (const pattern of this.suspiciousPatterns) {
      if (pattern.test(message)) {
        return { isSpam: true, reason: "Contains suspicious link/pattern" }
      }
    }

    // Check for repeated messages (spam flooding)
    const userSpamData = this.spamTracker.get(userId) || { messages: [], timestamps: [] }
    const now = Date.now()
    const fiveMinutesAgo = now - 5 * 60 * 1000

    // Clean old messages
    userSpamData.messages = userSpamData.messages.filter((_, index) => userSpamData.timestamps[index] > fiveMinutesAgo)
    userSpamData.timestamps = userSpamData.timestamps.filter((timestamp) => timestamp > fiveMinutesAgo)

    // Check for duplicate messages
    const duplicateCount = userSpamData.messages.filter((msg) => msg === message).length
    if (duplicateCount >= 2) {
      return { isSpam: true, reason: "Repeated message spam" }
    }

    // Check for message flooding (more than 5 messages in 1 minute)
    const oneMinuteAgo = now - 60 * 1000
    const recentMessages = userSpamData.timestamps.filter((timestamp) => timestamp > oneMinuteAgo)
    if (recentMessages.length >= 5) {
      return { isSpam: true, reason: "Message flooding" }
    }

    // Update spam tracker
    userSpamData.messages.push(message)
    userSpamData.timestamps.push(now)
    this.spamTracker.set(userId, userSpamData)

    return { isSpam: false }
  }

  // Issue warning to user
  async issueWarning(ctx, reason) {
    const userId = ctx.from.id
    const username = ctx.from.username || ctx.from.first_name
    const warnings = this.warningTracker.get(userId) || 0
    const newWarnings = warnings + 1

    this.warningTracker.set(userId, newWarnings)

    const warningMessage = `⚠️ *Warning ${newWarnings}/3*

@${username}, your message was removed for: ${reason}

🔴 *3 warnings = temporary ban*
📋 *Group Rules:*
• No spam or scam content
• No external links without permission
• Stay on topic (ZuckaBot discussion)
• Be respectful to community members

💡 *Need help?* Use /help or contact admins`

    try {
      await ctx.replyWithMarkdown(warningMessage)
      logActivity("WARNING_ISSUED", `User: ${userId} (${username}) - Reason: ${reason} - Count: ${newWarnings}`)

      // Auto-ban after 3 warnings
      if (newWarnings >= 3) {
        await this.banUser(ctx, "Exceeded warning limit (3/3)")
      }
    } catch (error) {
      console.error("Failed to issue warning:", error)
    }
  }

  // Ban user temporarily
  async banUser(ctx, reason) {
    const userId = ctx.from.id
    const username = ctx.from.username || ctx.from.first_name

    try {
      // Ban for 24 hours
      const banUntil = Math.floor(Date.now() / 1000) + 24 * 60 * 60

      await ctx.banChatMember(userId, banUntil)

      const banMessage = `🚫 *User Banned*

@${username} has been temporarily banned for 24 hours.
Reason: ${reason}

📋 *Appeal Process:*
Contact admins with your case if you believe this was a mistake.

🛡️ *This action helps keep our community safe and focused on ZuckaBot discussions.*`

      await ctx.replyWithMarkdown(banMessage)

      // Reset warnings
      this.warningTracker.delete(userId)

      logActivity("USER_BANNED", `User: ${userId} (${username}) - Reason: ${reason}`)

      // Update stats
      stats.spamBlocked++
      await saveStats()
    } catch (error) {
      console.error("Failed to ban user:", error)
    }
  }

  // Delete message and handle moderation
  async moderateMessage(ctx, spamCheck) {
    try {
      // Delete the message
      await ctx.deleteMessage()

      // Issue warning
      await this.issueWarning(ctx, spamCheck.reason)

      // Update stats
      stats.spamBlocked++
      await saveStats()
    } catch (error) {
      console.error("Failed to moderate message:", error)
    }
  }

  // Check if user is allowed to post links
  canPostLinks(userId) {
    return isAdmin(userId) || this.isVIPMember(userId)
  }

  // Check if user is VIP (can be expanded)
  isVIPMember(userId) {
    // Add logic for VIP members (early supporters, verified users, etc.)
    return false
  }
}

const moderator = new GroupModerator()

// Message moderation middleware
bot.on("text", async (ctx, next) => {
  try {
    // Skip moderation for private chats and admins
    if (ctx.chat.type === "private" || isAdmin(ctx.from?.id)) {
      return next()
    }

    // Skip commands
    if (ctx.message.text.startsWith("/")) {
      return next()
    }

    const message = ctx.message.text
    const userId = ctx.from.id

    // Check for spam
    const spamCheck = moderator.isSpam(message, userId)

    if (spamCheck.isSpam && settings.autoModeration.enabled) {
      await moderator.moderateMessage(ctx, spamCheck)
      return // Don't continue processing
    }

    // Check message length
    if (message.length > settings.autoModeration.maxMessageLength) {
      await moderator.moderateMessage(ctx, { reason: "Message too long (spam)" })
      return
    }

    // Update stats
    stats.messagesProcessed++
    if (stats.messagesProcessed % 100 === 0) {
      await saveStats()
    }

    return next()
  } catch (error) {
    console.error("Moderation middleware error:", error)
    return next()
  }
})

// Admin commands for moderation
bot.command("warn", async (ctx) => {
  if (!isAdmin(ctx.from?.id)) {
    return ctx.reply("❌ Admin access required.")
  }

  const args = ctx.message.text.split(" ").slice(1)
  if (args.length < 2) {
    return ctx.reply("Usage: /warn @username reason")
  }

  const username = args[0].replace("@", "")
  const reason = args.slice(1).join(" ")

  // Find user in recent messages (simplified - in production, you'd maintain a user database)
  const warningMessage = `⚠️ *Manual Warning Issued*

@${username} has been warned by an admin.
Reason: ${reason}

Please follow group rules to avoid further action.`

  await ctx.replyWithMarkdown(warningMessage)
  logActivity("MANUAL_WARNING", `Admin: ${ctx.from.id} warned ${username} for: ${reason}`)
})

bot.command("ban", async (ctx) => {
  if (!isAdmin(ctx.from?.id)) {
    return ctx.reply("❌ Admin access required.")
  }

  const args = ctx.message.text.split(" ").slice(1)
  if (args.length < 1) {
    return ctx.reply("Usage: /ban @username [reason]")
  }

  const username = args[0].replace("@", "")
  const reason = args.slice(1).join(" ") || "Manual ban by admin"

  const banMessage = `🚫 *Manual Ban Issued*

@${username} has been banned by an admin.
Reason: ${reason}

This action was taken to maintain community standards.`

  await ctx.replyWithMarkdown(banMessage)
  logActivity("MANUAL_BAN", `Admin: ${ctx.from.id} banned ${username} for: ${reason}`)
})

bot.command("modstats", async (ctx) => {
  if (!isAdmin(ctx.from?.id)) {
    return ctx.reply("❌ Admin access required.")
  }

  const totalWarnings = Array.from(moderator.warningTracker.values()).reduce((sum, count) => sum + count, 0)
  const usersWithWarnings = moderator.warningTracker.size

  const statsMessage = `📊 *Moderation Statistics*

📈 *Messages Processed:* ${stats.messagesProcessed.toLocaleString()}
🚫 *Spam Blocked:* ${stats.spamBlocked.toLocaleString()}
⚠️ *Total Warnings:* ${totalWarnings}
👥 *Users with Warnings:* ${usersWithWarnings}
🛡️ *Auto-Moderation:* ${settings.autoModeration.enabled ? "✅ Enabled" : "❌ Disabled"}

🔧 *Settings:*
• Max Message Length: ${settings.autoModeration.maxMessageLength}
• Delete Spam: ${settings.autoModeration.deleteSpam ? "✅" : "❌"}
• Delete Links: ${settings.autoModeration.deleteLinks ? "✅" : "❌"}

📋 *Banned Words:* ${moderator.bannedWords.length} words monitored`

  await ctx.replyWithMarkdown(statsMessage)
  logActivity("MOD_STATS_VIEWED", `Admin: ${ctx.from.id}`)
})

bot.command("rules", (ctx) => {
  const rulesMessage = `📋 *ZuckaBot Community Rules*

🎯 *Purpose:* Discussion about ZuckaBot project, giveaway, and crypto topics

✅ *Allowed:*
• Questions about ZuckaBot and claiming
• Sharing success stories
• Technical discussions
• Helping other members
• Constructive feedback

❌ *Not Allowed:*
• Spam or repeated messages
• Scam links or fake projects
• External group/channel promotion
• Offensive language or harassment
• Off-topic discussions
• FUD or misleading information

⚠️ *Warning System:*
• 1st Warning: Message deleted + warning
• 2nd Warning: Message deleted + final warning
• 3rd Warning: 24-hour ban

🛡️ *Admins are here to help!*
Contact us for support or to report issues.

💡 *Need help?* Use /help or /faq commands`

  ctx.replyWithMarkdown(rulesMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
          { text: "❓ Get Help", callback_data: "help_menu" },
        ],
      ],
    },
  })

  logActivity("RULES_VIEWED", `User: ${ctx.from.id}`)
})

export { moderator, GroupModerator }
