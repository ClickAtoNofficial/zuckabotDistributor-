import { bot, logActivity, isAdmin } from "./bot.js"

const SOCIAL_LINKS = {
  website: "https://www.zuckabot.xyz",
  telegram: {
    channel: "https://t.me/zuckabotofficial/1",
    group: "https://t.me/+7RoqrUrbdcY5ZDg0",
  },
  twitter: "https://x.com/zuckabottoken",
  facebook: "https://facebook.com/zuckabottoken", // Add when available
  youtube: "https://youtube.com/@zuckabottoken", // Add when available
  github: "https://github.com/zuckabottoken", // Add when available
}

class SocialIntegration {
  constructor() {
    this.trackingData = new Map()
  }

  // Generate social links menu
  getSocialLinksKeyboard() {
    return {
      inline_keyboard: [
        [
          { text: "🌐 Website & dApp", url: SOCIAL_LINKS.website },
          { text: "💬 Join Group", url: SOCIAL_LINKS.telegram.group },
        ],
        [
          { text: "📢 Official Channel", url: SOCIAL_LINKS.telegram.channel },
          { text: "🐦 Follow X", url: SOCIAL_LINKS.twitter },
        ],
        [{ text: "🔗 All Links", callback_data: "show_all_links" }],
      ],
    }
  }

  // Generate comprehensive links message
  getAllLinksMessage() {
    return `🔗 *ZuckaBot Official Links & Social Media*

🌐 *Main Platform:*
• Website & dApp: ${SOCIAL_LINKS.website}

📱 *Telegram:*
• 📢 Official Channel: ${SOCIAL_LINKS.telegram.channel}
• 💬 Community Group: ${SOCIAL_LINKS.telegram.group}

🐦 *Social Media:*
• X (Twitter): ${SOCIAL_LINKS.twitter}

🎯 *Quick Actions:*
• Claim your 1,500 ZUCKA tokens
• Join our growing community
• Stay updated on launch news
• Get help from admins

⚡ *Pro Tip:* Bookmark our website for easy access to the dApp!

🚀 *Join thousands of users who already claimed their tokens!*`
  }

  // Track social media engagement
  trackEngagement(userId, platform, action) {
    const userKey = `${userId}_${platform}`
    const currentData = this.trackingData.get(userKey) || {
      userId,
      platform,
      actions: [],
      firstEngagement: Date.now(),
    }

    currentData.actions.push({
      action,
      timestamp: Date.now(),
    })

    this.trackingData.set(userKey, currentData)
    logActivity("SOCIAL_ENGAGEMENT", `User: ${userId} - Platform: ${platform} - Action: ${action}`)
  }

  // Generate social verification tasks
  getSocialTasksMessage() {
    return `📱 *Social Media Verification Tasks*

Complete ALL tasks below to qualify for your 1,500 ZUCKA tokens:

🐦 *X (Twitter) Tasks:*
✅ Follow @zuckabottoken
✅ Like our pinned post
✅ Retweet with comment
✅ Share to 5+ friends/groups

📱 *Telegram Tasks:*
✅ Join official channel
✅ Join community group
✅ Share channel to 5+ contacts

📘 *Facebook Tasks:* (Optional bonus)
✅ Like our page
✅ Share our posts

📋 *Submission:*
After completing tasks, submit proof links in the dApp verification section.

💡 *Important:* All tasks must be completed before claiming tokens!`
  }

  // Generate social proof message
  getSocialProofMessage(stats) {
    return `🔥 *ZuckaBot Social Media Growth*

📊 *Community Stats:*
👥 Telegram Members: ${stats.telegramMembers || "15,000+"}
🐦 X Followers: ${stats.twitterFollowers || "8,500+"}
📢 Channel Subscribers: ${stats.channelSubscribers || "12,000+"}
💬 Active Daily Users: ${stats.dailyActiveUsers || "2,500+"}

🎯 *Engagement Highlights:*
• 95% completion rate on social tasks
• 4.8/5 community satisfaction rating
• 24/7 active community discussions
• Real-time support from admins

🚀 *Join the fastest-growing crypto community!*

🔗 Links: /links
💬 Support: Contact admins`
  }
}

const socialIntegration = new SocialIntegration()

// Social links command
bot.command("social", (ctx) => {
  const message = socialIntegration.getAllLinksMessage()

  ctx.replyWithMarkdown(message, {
    reply_markup: socialIntegration.getSocialLinksKeyboard(),
    disable_web_page_preview: true,
  })

  socialIntegration.trackEngagement(ctx.from.id, "telegram", "social_command")
  logActivity("SOCIAL_COMMAND", `User: ${ctx.from.id}`)
})

// Social tasks command
bot.command("tasks", (ctx) => {
  const message = socialIntegration.getSocialTasksMessage()

  ctx.replyWithMarkdown(message, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🐦 Follow X", url: SOCIAL_LINKS.twitter },
          { text: "📢 Join Channel", url: SOCIAL_LINKS.telegram.channel },
        ],
        [
          { text: "💬 Join Group", url: SOCIAL_LINKS.telegram.group },
          { text: "🎯 Start Claiming", url: SOCIAL_LINKS.website },
        ],
      ],
    },
  })

  socialIntegration.trackEngagement(ctx.from.id, "telegram", "tasks_command")
  logActivity("TASKS_COMMAND", `User: ${ctx.from.id}`)
})

// Community stats command
bot.command("community", async (ctx) => {
  // In a real implementation, you'd fetch these from APIs
  const mockStats = {
    telegramMembers: "15,247",
    twitterFollowers: "8,932",
    channelSubscribers: "12,156",
    dailyActiveUsers: "2,847",
  }

  const message = socialIntegration.getSocialProofMessage(mockStats)

  await ctx.replyWithMarkdown(message, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "📊 Live Stats", url: `${SOCIAL_LINKS.website}#stats` },
          { text: "💬 Join Community", url: SOCIAL_LINKS.telegram.group },
        ],
      ],
    },
  })

  socialIntegration.trackEngagement(ctx.from.id, "telegram", "community_stats")
  logActivity("COMMUNITY_COMMAND", `User: ${ctx.from.id}`)
})

// Handle callback queries for social interactions
bot.on("callback_query", async (ctx) => {
  const data = ctx.callbackQuery.data

  if (data === "show_all_links") {
    const message = socialIntegration.getAllLinksMessage()

    await ctx.editMessageText(message, {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "🎯 Claim Tokens", url: SOCIAL_LINKS.website },
            { text: "💬 Join Group", url: SOCIAL_LINKS.telegram.group },
          ],
          [{ text: "🔙 Back to Menu", callback_data: "back_to_social_menu" }],
        ],
      },
      disable_web_page_preview: true,
    })

    socialIntegration.trackEngagement(ctx.from.id, "telegram", "view_all_links")
  } else if (data === "back_to_social_menu") {
    const message = `🔗 *ZuckaBot Social Links*

Choose an option below to connect with our community:`

    await ctx.editMessageText(message, {
      parse_mode: "Markdown",
      reply_markup: socialIntegration.getSocialLinksKeyboard(),
    })
  } else if (data === "help_menu") {
    const helpMessage = `🆘 *ZuckaBot Help Center*

🎯 *Quick Help:*
• /claim - Step-by-step claiming guide
• /faq - Frequently asked questions
• /links - All official links
• /tasks - Social media requirements
• /stats - Live giveaway statistics

💬 *Need Personal Help?*
Contact our admins in the group chat with:
• Your wallet address
• Screenshot of any errors
• Detailed description of your issue

🔧 *Common Issues:*
• Clear browser cache
• Try different wallet
• Ensure sufficient BNB for gas
• Check BSC network settings

📱 *Best Support:* Join our group chat for fastest response!`

    await ctx.editMessageText(helpMessage, {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "💬 Get Help in Group", url: SOCIAL_LINKS.telegram.group },
            { text: "📋 View FAQ", callback_data: "faq_menu" },
          ],
          [{ text: "🔙 Back", callback_data: "back_to_social_menu" }],
        ],
      },
    })

    socialIntegration.trackEngagement(ctx.from.id, "telegram", "help_menu")
  }

  await ctx.answerCbQuery()
})

// Admin command to view social engagement stats
bot.command("socialstats", async (ctx) => {
  if (!isAdmin(ctx.from?.id)) {
    return ctx.reply("❌ Admin access required.")
  }

  const totalEngagements = socialIntegration.trackingData.size
  const platformStats = {}

  // Analyze engagement data
  for (const [key, data] of socialIntegration.trackingData.entries()) {
    if (!platformStats[data.platform]) {
      platformStats[data.platform] = {
        users: 0,
        actions: 0,
      }
    }
    platformStats[data.platform].users++
    platformStats[data.platform].actions += data.actions.length
  }

  let statsText = `📊 *Social Media Engagement Statistics*

👥 *Total Engaged Users:* ${totalEngagements}

📱 *Platform Breakdown:*`

  for (const [platform, stats] of Object.entries(platformStats)) {
    statsText += `\n• ${platform}: ${stats.users} users, ${stats.actions} actions`
  }

  statsText += `\n\n🔗 *Official Links:*
• Website: ${SOCIAL_LINKS.website}
• Telegram Group: ${SOCIAL_LINKS.telegram.group}
• Telegram Channel: ${SOCIAL_LINKS.telegram.channel}
• X (Twitter): ${SOCIAL_LINKS.twitter}

💡 *Use /community to see public stats*`

  await ctx.replyWithMarkdown(statsText, { disable_web_page_preview: true })
  logActivity("SOCIAL_STATS_VIEWED", `Admin: ${ctx.from.id}`)
})

// Auto-promote social links in group (every 2 hours)
setInterval(
  async () => {
    try {
      if (process.env.GROUP_ID) {
        const promoMessage = `🚀 *Stay Connected with ZuckaBot!*

📱 *Join all our platforms for updates:*
• 📢 Channel: ${SOCIAL_LINKS.telegram.channel}
• 🐦 X: ${SOCIAL_LINKS.twitter}
• 🌐 dApp: ${SOCIAL_LINKS.website}

💰 *Don't forget to claim your 1,500 ZUCKA tokens!*

Use /links for all official links`

        await bot.telegram.sendMessage(process.env.GROUP_ID, promoMessage, {
          parse_mode: "Markdown",
          reply_markup: socialIntegration.getSocialLinksKeyboard(),
          disable_web_page_preview: true,
        })

        logActivity("AUTO_SOCIAL_PROMO", "Sent to group")
      }
    } catch (error) {
      console.error("Failed to send auto social promo:", error)
    }
  },
  2 * 60 * 60 * 1000,
) // Every 2 hours

export { socialIntegration, SocialIntegration, SOCIAL_LINKS }
