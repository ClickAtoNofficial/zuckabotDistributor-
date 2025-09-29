import { bot, logActivity } from "./bot.js"
import { SOCIAL_LINKS } from "./social-integration.js"

// Enhanced help command with comprehensive information
bot.command("help", (ctx) => {
  const helpMessage = `🤖 *ZuckaBot Command Center*

🎯 *Claiming Commands:*
• /claim - Complete claiming guide
• /stats - Live giveaway statistics
• /tasks - Social media requirements

🔗 *Community Commands:*
• /links - All official links
• /social - Social media platforms
• /community - Community statistics
• /rules - Group rules and guidelines

❓ *Support Commands:*
• /faq - Frequently asked questions
• /help - This help menu

🛡️ *Admin Commands:* (Admins only)
• /modstats - Moderation statistics
• /socialstats - Social engagement stats
• /faqstats - FAQ usage statistics

💡 *Pro Tips:*
• Use /faq <question> to search specific answers
• Join our group for fastest support
• Bookmark www.zuckabot.xyz for easy access

🚀 *Ready to claim your 1,500 ZUCKA tokens?*`

  ctx.replyWithMarkdown(helpMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🎯 Start Claiming", url: SOCIAL_LINKS.website },
          { text: "💬 Join Group", url: SOCIAL_LINKS.telegram.group },
        ],
        [
          { text: "📋 View FAQ", callback_data: "faq_menu" },
          { text: "🔗 All Links", callback_data: "show_all_links" },
        ],
      ],
    },
  })

  logActivity("HELP_COMMAND", `User: ${ctx.from.id}`)
})

// Enhanced claim command with step-by-step guide
bot.command("claim", (ctx) => {
  const claimGuide = `🎯 *Complete ZuckaBot Claiming Guide*

📋 *Step-by-Step Process:*

1️⃣ *Visit dApp*
   • Go to www.zuckabot.xyz
   • Use mobile wallet browser for best experience

2️⃣ *Connect Wallet*
   • Click "Connect Wallet"
   • Choose MetaMask or Trust Wallet
   • Ensure you're on BSC network

3️⃣ *Complete Social Tasks*
   • Follow @zuckabottoken on X
   • Join Telegram channel & group
   • Like and share required posts
   • Submit proof links

4️⃣ *Initiate Claim*
   • Click "Initiate Claim" button
   • Confirm transaction (~$0.25 BNB fee)
   • Wait for confirmation

5️⃣ *Security Countdown*
   • 10 minutes + 30 seconds countdown
   • Smart contract security feature
   • Timer syncs automatically

6️⃣ *Finalize Claim*
   • "Finalize" button appears when timer ends
   • Confirm final transaction
   • Receive 1,500 ZUCKA tokens instantly!

💰 *Reward:* 1,500 ZUCKA = $75 value
⚡ *Total Cost:* ~$0.50 in BNB fees
📈 *Net Profit:* ~$74.50

🆘 *Need Help?* Join our group for support!`

  ctx.replyWithMarkdown(claimGuide, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🚀 Start Claiming Now", url: SOCIAL_LINKS.website },
          { text: "📱 View Tasks", callback_data: "social_tasks" },
        ],
        [
          { text: "💬 Get Help", url: SOCIAL_LINKS.telegram.group },
          { text: "📊 Live Stats", callback_data: "live_stats" },
        ],
      ],
    },
  })

  logActivity("CLAIM_COMMAND", `User: ${ctx.from.id}`)
})

// Enhanced stats command
bot.command("stats", async (ctx) => {
  // In production, fetch real stats from your smart contract
  const mockStats = {
    totalPool: 200000000,
    claimedTokens: 19147500,
    totalClaims: 12765,
    remainingTokens: 180852500,
    remainingClaims: 120568,
    bnbPrice: 645.32,
    tokenValue: 0.05,
    totalValueDistributed: 957375,
  }

  const claimedPercentage = ((mockStats.claimedTokens / mockStats.totalPool) * 100).toFixed(1)

  const statsMessage = `📊 *ZuckaBot Live Giveaway Statistics*

🎯 *Giveaway Pool:*
• Total Pool: ${mockStats.totalPool.toLocaleString()} ZUCKA
• Claimed: ${mockStats.claimedTokens.toLocaleString()} ZUCKA (${claimedPercentage}%)
• Remaining: ${mockStats.remainingTokens.toLocaleString()} ZUCKA

👥 *Claims Data:*
• Total Claims: ${mockStats.totalClaims.toLocaleString()}
• Claims Remaining: ${mockStats.remainingClaims.toLocaleString()}
• Individual Reward: 1,500 ZUCKA

💰 *Value Information:*
• Token Price: $${mockStats.tokenValue}
• BNB Price: $${mockStats.bnbPrice}
• Total Value Distributed: $${mockStats.totalValueDistributed.toLocaleString()}
• Your Reward Value: $75.00

⚡ *Status:* 🟢 ACTIVE - Claim yours now!

🚀 *Don't wait - join ${mockStats.totalClaims.toLocaleString()}+ successful claimants!*`

  await ctx.replyWithMarkdown(statsMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🎯 Claim Now", url: SOCIAL_LINKS.website },
          { text: "🔄 Refresh Stats", callback_data: "refresh_stats" },
        ],
        [{ text: "💬 Join Community", url: SOCIAL_LINKS.telegram.group }],
      ],
    },
  })

  logActivity("STATS_COMMAND", `User: ${ctx.from.id}`)
})

export { bot }
