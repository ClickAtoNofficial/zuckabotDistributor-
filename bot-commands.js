import { bot, settings, stats, saveStats, isAdmin, logActivity } from "./bot.js"

// Claim command - Step-by-step guide
bot.command("claim", async (ctx) => {
  const claimGuide = `
🎯 *How to Claim Your 1,500 ZUCKA Tokens*

*Step 1: Visit dApp*
🌐 Go to: www.zuckabot.xyz

*Step 2: Connect Wallet*
🔗 Click "Connect Wallet"
💼 Use MetaMask or WalletConnect
🔧 Network: Binance Smart Chain

*Step 3: Complete Social Tasks*
📱 Telegram: Join + Share
🐦 X (Twitter): Follow + Retweet  
📘 Facebook: Like + Share

*Step 4: Claim Process*
⚡ Click "Initiate Claim"
⏱️ Wait 10min 30sec security countdown
✅ Click "Finalize Claim"
💰 Receive 1,500 ZUCKA ($75 value)

*Need Help?*
❓ /help - All commands
📊 /stats - Live giveaway data
🔗 /links - Official links

*Security Note:*
🛡️ Only claim from www.zuckabot.xyz
⚠️ Never share your private keys!
  `

  try {
    await ctx.replyWithPhoto(
      { source: "./assets/zucka-promo.jpg" },
      {
        caption: claimGuide,
        parse_mode: "Markdown",
      },
    )
  } catch (error) {
    await ctx.replyWithMarkdown(claimGuide)
  }

  logActivity("CLAIM_COMMAND", `User: ${ctx.from.id}`)
})

// Stats command - Live giveaway statistics
bot.command("stats", async (ctx) => {
  try {
    // Fetch live stats from dApp API
    const response = await fetch("https://www.zuckabot.xyz/api/stats")
    const liveStats = await response.json()

    const statsMessage = `
📊 *ZuckaBot Live Statistics*

🎁 *Giveaway Progress:*
💰 Tokens Claimed: ${liveStats.tokensClaimed?.toLocaleString() || "Loading..."}
👥 Total Claimers: ${liveStats.totalClaimers?.toLocaleString() || "Loading..."}
🏆 Remaining Pool: ${liveStats.remainingTokens?.toLocaleString() || "200,000,000"} ZUCKA

💎 *Token Info:*
🔢 Total Supply: 1,000,000,000 ZUCKA
💵 Launch Price: $0.05
🎯 Individual Reward: 1,500 ZUCKA
💰 Reward Value: $75

⏰ *Launch Countdown:*
🚀 Target Date: October 15, 2025
📈 Platform: PancakeSwap
🔗 Network: Binance Smart Chain

📱 *Community Stats:*
👥 Telegram Members: ${stats.totalMembers}
💬 Messages Today: ${stats.messagesProcessed}
🛡️ Spam Blocked: ${stats.spamBlocked}

🌐 *Claim Now:* www.zuckabot.xyz
    `

    await ctx.replyWithMarkdown(statsMessage)
  } catch (error) {
    const fallbackStats = `
📊 *ZuckaBot Statistics*

🎁 *Giveaway Pool:* 200,000,000 ZUCKA
💰 *Individual Reward:* 1,500 ZUCKA ($75)
🚀 *Launch:* October 15, 2025
🌐 *Claim:* www.zuckabot.xyz

Use /claim for step-by-step guide!
    `
    await ctx.replyWithMarkdown(fallbackStats)
  }

  logActivity("STATS_COMMAND", `User: ${ctx.from.id}`)
})

// Links command - Official links
bot.command("links", async (ctx) => {
  const linksMessage = `
🔗 *Official ZuckaBot Links*

🌐 *Main dApp:*
www.zuckabot.xyz

📱 *Social Media:*
📢 Telegram: https://t.me/zuckabotofficial
🐦 X (Twitter): https://x.com/zuckabottoken
📘 Facebook: https://web.facebook.com/profile.php?id=61579580776149

📋 *Resources:*
📄 Whitepaper: www.zuckabot.xyz/whitepaper
🎁 Giveaway: www.zuckabot.xyz/giveaway

🔐 *Contract Addresses:*
🪙 Token: \`0x54bff3901d7d27ffe21b9a23bc8efb48c9847048\`
📦 Distributor: \`0xec222Dba73C17877773E411D15904bf205FbA149\`

⚠️ *Security Warning:*
Only use official links above!
Never share your private keys!
  `

  await ctx.replyWithMarkdown(linksMessage)
  logActivity("LINKS_COMMAND", `User: ${ctx.from.id}`)
})

// Help command - All available commands
bot.command("help", async (ctx) => {
  const helpMessage = `
❓ *ZuckaBot Commands Help*

🎯 *Giveaway Commands:*
/claim - Step-by-step claiming guide
/stats - Live giveaway statistics
/links - Official links & contracts

🤖 *Bot Commands:*
/start - Welcome message
/help - This help menu
/about - Project information

👑 *Admin Commands:* ${isAdmin(ctx.from.id) ? "(Available)" : "(Admin Only)"}
/announce - Send announcement
/setwelcome - Update welcome message
/moderation - Toggle auto-moderation
/broadcast - Send message to all groups

🚀 *Quick Actions:*
• Visit: www.zuckabot.xyz
• Join: https://t.me/zuckabotofficial
• Follow: https://x.com/zuckabottoken

Need more help? Contact admins!
  `

  await ctx.replyWithMarkdown(helpMessage)
  logActivity("HELP_COMMAND", `User: ${ctx.from.id}`)
})

// About command - Project information
bot.command("about", async (ctx) => {
  const aboutMessage = `
🚀 *About ZuckaBot*

🤖 *Vision:*
AI-powered cryptocurrency ecosystem combining artificial intelligence with blockchain technology, inspired by Meta's AI innovations.

💎 *Tokenomics:*
• Total Supply: 1,000,000,000 ZUCKA
• Pre-Launch Giveaway: 20% (200M)
• Liquidity Pool: 40% (400M)
• Development: 25% (250M)
• Team & Advisors: 15% (200M)

🔧 *Technology:*
• Blockchain: Binance Smart Chain
• Standard: ERC20
• Security: Audited contracts
• AI Features: Trading algorithms

📅 *Roadmap:*
• Phase 1: Pre-Launch (Current)
• Phase 2: PancakeSwap Launch
• Phase 3: AI Integration
• Phase 4: Multi-chain Expansion

🌐 Learn more: www.zuckabot.xyz/whitepaper
  `

  await ctx.replyWithMarkdown(aboutMessage)
  logActivity("ABOUT_COMMAND", `User: ${ctx.from.id}`)
})

// Welcome new members
bot.on("new_chat_members", async (ctx) => {
  const newMembers = ctx.message.new_chat_members

  for (const member of newMembers) {
    if (!member.is_bot) {
      stats.totalMembers++
      stats.welcomesSent++

      const personalWelcome = `
👋 Welcome ${member.first_name}!

${settings.welcomeMessage}

🎯 *Ready to claim 1,500 ZUCKA?*
Use /claim for step-by-step guide!
      `

      try {
        await ctx.replyWithPhoto(
          { source: "./assets/zucka-promo.jpg" },
          {
            caption: personalWelcome,
            parse_mode: "Markdown",
          },
        )
      } catch (error) {
        await ctx.replyWithMarkdown(personalWelcome)
      }

      logActivity("NEW_MEMBER", `${member.first_name} (${member.id})`)
    }
  }

  await saveStats()
})

// Auto-delete spam and moderate content
bot.on("message", async (ctx) => {
  if (ctx.message.text && settings.autoModeration.enabled) {
    const message = ctx.message.text.toLowerCase()

    // Check for banned words
    const hasBannedWords = settings.autoModeration.bannedWords.some((word) => message.includes(word.toLowerCase()))

    // Check message length
    const isTooLong = message.length > settings.autoModeration.maxMessageLength

    if (hasBannedWords || isTooLong) {
      try {
        await ctx.deleteMessage()
        stats.spamBlocked++
        await saveStats()
        logActivity("SPAM_BLOCKED", `User: ${ctx.from.id}, Reason: ${hasBannedWords ? "Banned words" : "Too long"}`)
      } catch (error) {
        logActivity("DELETE_FAILED", `Message: ${ctx.message.message_id}`)
      }
    }
  }

  stats.messagesProcessed++
  if (stats.messagesProcessed % 100 === 0) {
    await saveStats()
  }
})

export { bot }
