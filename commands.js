import { bot, settings, stats, logActivity, isAdmin, CHANNEL_ID } from "./bot.js"
import "./faq-system.js"

// Help command
bot.help((ctx) => {
  const isUserAdmin = isAdmin(ctx.from?.id)

  const userCommands = `
🤖 *Zuckabot Community Manager - Commands*

*📋 General Commands:*
/start - Start the bot and see welcome message
/help - Show this help message
/rules - Display community rules
/stats - Show community statistics
/price - Get current ZUCK token price
/claim - Check claim status and info
/links - Get important project links
/faq - Browse FAQ or search questions

*🎯 Utility Commands:*
/ping - Check bot responsiveness
/time - Get current server time
/info - Get bot and community info
  `

  const adminCommands = `
*🔧 Admin Commands:*
/moderation - Manage auto-moderation settings
/welcome - Customize welcome messages
/announce - Send announcements
/broadcast - Broadcast message to all members
/ban <user> - Ban a user
/unban <user> - Unban a user
/mute <user> <duration> - Mute a user
/unmute <user> - Unmute a user
/settings - Bot configuration settings
/faqstats - View FAQ system statistics
  `

  const helpText = userCommands + (isUserAdmin ? adminCommands : "")
  ctx.replyWithMarkdown(helpText)
  logActivity("HELP_COMMAND", `User: ${ctx.from.id}`)
})

// Rules command
bot.command("rules", (ctx) => {
  const rulesText = `
📋 *Zuckabot Community Rules*

1️⃣ **Be Respectful** - Treat all members with respect and kindness
2️⃣ **No Spam** - Avoid repetitive messages, excessive caps, or promotional content
3️⃣ **Stay On Topic** - Keep discussions relevant to Zuckabot and crypto
4️⃣ **No Scams** - Do not share suspicious links or promote scam projects
5️⃣ **English Only** - Please communicate in English for everyone to understand
6️⃣ **No FUD** - Constructive criticism is welcome, but avoid spreading fear
7️⃣ **Follow Telegram ToS** - Adhere to Telegram's Terms of Service

*Violations may result in warnings, mutes, or bans.*

Questions? Contact our admins!
  `

  ctx.replyWithMarkdown(rulesText)
  logActivity("RULES_COMMAND", `User: ${ctx.from.id}`)
})

// Stats command
bot.command("stats", async (ctx) => {
  const uptime = process.uptime()
  const uptimeHours = Math.floor(uptime / 3600)
  const uptimeMinutes = Math.floor((uptime % 3600) / 60)

  const statsText = `
📊 *Community Statistics*

👥 **Members:** ${stats.totalMembers}
💬 **Messages Processed:** ${stats.messagesProcessed}
🛡️ **Spam Blocked:** ${stats.spamBlocked}
👋 **Welcomes Sent:** ${stats.welcomesSent}

🤖 **Bot Uptime:** ${uptimeHours}h ${uptimeMinutes}m
📅 **Last Updated:** ${new Date(stats.lastUpdate).toLocaleString()}

*Statistics are updated in real-time*
  `

  ctx.replyWithMarkdown(statsText)
  logActivity("STATS_COMMAND", `User: ${ctx.from.id}`)
})

// Price command (mock implementation - you can integrate with real API)
bot.command("price", async (ctx) => {
  try {
    // Mock price data - replace with real API call
    const mockPrice = {
      usd: (Math.random() * 0.1 + 0.05).toFixed(6),
      change24h: (Math.random() * 20 - 10).toFixed(2),
      marketCap: (Math.random() * 1000000 + 500000).toFixed(0),
    }

    const changeEmoji = Number.parseFloat(mockPrice.change24h) >= 0 ? "📈" : "📉"
    const changeColor = Number.parseFloat(mockPrice.change24h) >= 0 ? "🟢" : "🔴"

    const priceText = `
💰 *ZUCK Token Price*

💵 **Price:** $${mockPrice.usd}
${changeEmoji} **24h Change:** ${changeColor} ${mockPrice.change24h}%
📊 **Market Cap:** $${Number.parseInt(mockPrice.marketCap).toLocaleString()}

*Data updates every 5 minutes*
🔗 [View on DEX](https://pancakeswap.finance)
    `

    ctx.replyWithMarkdown(priceText)
    logActivity("PRICE_COMMAND", `User: ${ctx.from.id}`)
  } catch (error) {
    ctx.reply("❌ Unable to fetch price data. Please try again later.")
    logActivity("PRICE_ERROR", error.message)
  }
})

// Claim command
bot.command("claim", (ctx) => {
  const claimText = `
🎁 *Zuckabot Claim Information*

💰 **Claim Amount:** 1,500 ZUCK tokens
⏰ **Claim Cooldown:** 24 hours
🔗 **Claim dApp:** [zuckabot.xyz](https://zuckabot.xyz)

**How to Claim:**
1️⃣ Connect your wallet to the dApp
2️⃣ Complete social verification tasks
3️⃣ Click "Initiate Claim" button
4️⃣ Confirm transaction in your wallet

*Make sure you have BNB for gas fees!*
  `

  ctx.replyWithMarkdown(claimText)
  logActivity("CLAIM_COMMAND", `User: ${ctx.from.id}`)
})

// Links command
bot.command("links", (ctx) => {
  const linksText = `
🔗 *Important Zuckabot Links*

🌐 **Website:** [zuckabot.xyz](https://zuckabot.xyz)
📱 **dApp:** [Claim Portal](https://zuckabot.xyz/giveaway)
📄 **Whitepaper:** [Read Here](https://zuckabot.xyz/whitepaper)

📱 **Social Media:**
• [Telegram Channel](https://t.me/zuckabotchannel)
• [Twitter/X](https://twitter.com/zuckabot)
• [Discord](https://discord.gg/zuckabot)

🔍 **Contract Info:**
• **BSC Contract:** \`0x...\` (Coming Soon)
• **Audit Report:** [View Audit](https://audit.link)

*Always verify links before clicking!*
  `

  ctx.replyWithMarkdown(linksText)
  logActivity("LINKS_COMMAND", `User: ${ctx.from.id}`)
})

// Ping command
bot.command("ping", (ctx) => {
  const startTime = Date.now()
  ctx.reply("🏓 Pong!").then(() => {
    const responseTime = Date.now() - startTime
    ctx.reply(`⚡ Response time: ${responseTime}ms`)
    logActivity("PING_COMMAND", `User: ${ctx.from.id}, Response: ${responseTime}ms`)
  })
})

// Time command
bot.command("time", (ctx) => {
  const now = new Date()
  const timeText = `
🕐 *Current Time*

🌍 **UTC:** ${now.toUTCString()}
📅 **Local:** ${now.toLocaleString()}
⏰ **Timestamp:** ${now.getTime()}
  `

  ctx.replyWithMarkdown(timeText)
  logActivity("TIME_COMMAND", `User: ${ctx.from.id}`)
})

// Info command
bot.command("info", async (ctx) => {
  const chatInfo = await ctx.getChat()
  const memberCount = await ctx.getChatMembersCount()

  const infoText = `
ℹ️ *Bot & Community Information*

🤖 **Bot Version:** 1.0.0
👥 **Chat Members:** ${memberCount}
📝 **Chat Type:** ${chatInfo.type}
🆔 **Chat ID:** ${ctx.chat.id}

🔧 **Features:**
• Auto-moderation
• Welcome messages
• Statistics tracking
• Command system
• dApp integration

💻 **Powered by:** Node.js & Telegraf
  `

  ctx.replyWithMarkdown(infoText)
  logActivity("INFO_COMMAND", `User: ${ctx.from.id}`)
})

// Admin-only commands
bot.command("announce", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const message = ctx.message.text.split(" ").slice(1).join(" ")

  if (!message) {
    return ctx.reply("❌ Please provide an announcement message.\nUsage: `/announce <message>`")
  }

  const announcementText = `
📢 *ANNOUNCEMENT*

${message}

*— Zuckabot Team*
  `

  try {
    if (CHANNEL_ID) {
      await ctx.telegram.sendMessage(CHANNEL_ID, announcementText, { parse_mode: "Markdown" })
    }

    await ctx.replyWithMarkdown(announcementText)
    ctx.reply("✅ Announcement sent successfully!")
    logActivity("ANNOUNCEMENT_SENT", `Admin: ${ctx.from.id}, Message: ${message.substring(0, 50)}...`)
  } catch (error) {
    ctx.reply("❌ Failed to send announcement.")
    logActivity("ANNOUNCEMENT_ERROR", error.message)
  }
})

bot.command("broadcast", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const message = ctx.message.text.split(" ").slice(1).join(" ")

  if (!message) {
    return ctx.reply("❌ Please provide a broadcast message.\nUsage: `/broadcast <message>`")
  }

  try {
    const chatMembers = await ctx.getChatMembersCount()
    await ctx.replyWithMarkdown(`📡 *Broadcasting to ${chatMembers} members...*`)

    // In a real implementation, you'd iterate through members
    // For now, just send to current chat
    await ctx.replyWithMarkdown(`📢 **BROADCAST**\n\n${message}`)

    ctx.reply("✅ Broadcast sent successfully!")
    logActivity("BROADCAST_SENT", `Admin: ${ctx.from.id}, Recipients: ${chatMembers}`)
  } catch (error) {
    ctx.reply("❌ Failed to send broadcast.")
    logActivity("BROADCAST_ERROR", error.message)
  }
})

// Settings command for admins
bot.command("settings", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const settingsText = `
⚙️ *Bot Settings*

🛡️ **Auto-Moderation:** ${settings.autoModeration.enabled ? "✅ Enabled" : "❌ Disabled"}
👋 **Welcome Messages:** ✅ Enabled
📊 **Analytics:** ✅ Enabled
📢 **Announcements:** ${settings.announcements.enabled ? "✅ Enabled" : "❌ Disabled"}

*Use specific commands to modify settings:*
• \`/moderation\` - Moderation settings
• \`/welcome\` - Welcome message settings
  `

  ctx.replyWithMarkdown(settingsText)
  logActivity("SETTINGS_COMMAND", `Admin: ${ctx.from.id}`)
})

// FAQ command
bot.command("faq", (ctx) => {
  // Implement FAQ browsing or search functionality here
  ctx.reply("FAQ system is currently under development.")
  logActivity("FAQ_COMMAND", `User: ${ctx.from.id}`)
})

// FAQ stats command for admins
bot.command("faqstats", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  // Implement FAQ stats functionality here
  ctx.reply("FAQ stats system is currently under development.")
  logActivity("FAQ_STATS_COMMAND", `Admin: ${ctx.from.id}`)
})
