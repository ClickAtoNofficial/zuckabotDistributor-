const TelegramBot = require("node-telegram-bot-api")

class TelegramStatsUpdater {
  constructor() {
    this.bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false })
    this.channelId = process.env.CHANNEL_ID
    this.groupId = process.env.GROUP_ID
    this.lastStatsMessage = null
    this.updateInterval = null
  }

  async sendStatsUpdate(stats) {
    try {
      const message = this.formatStatsMessage(stats)

      // Send to channel
      if (this.channelId) {
        await this.bot.sendMessage(this.channelId, message, {
          parse_mode: "Markdown",
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [
              [
                { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
                { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
              ],
              [
                { text: "🐦 Follow Twitter", url: "https://x.com/zuckabottoken" },
                { text: "📊 Live Stats", url: "https://www.zuckabot.xyz" },
              ],
            ],
          },
        })
      }

      // Send to group
      if (this.groupId) {
        await this.bot.sendMessage(this.groupId, message, {
          parse_mode: "Markdown",
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }

      console.log("[v0] Stats update sent to Telegram")
    } catch (error) {
      console.error("[v0] Failed to send stats update:", error)
    }
  }

  formatStatsMessage(stats) {
    const totalValue = (stats.claimedTokens * 0.05).toFixed(2)
    const remainingTokens = (200000000 - stats.claimedTokens).toLocaleString()
    const remainingValue = ((200000000 - stats.claimedTokens) * 0.05).toFixed(0)

    return `📊 **ZuckaBot Live Stats Update** 📊

🎯 **Current Giveaway Progress:**
• **Total Claims:** ${stats.currentClaims.toLocaleString()}
• **Tokens Distributed:** ${stats.claimedTokens.toLocaleString()} ZUCKA
• **Value Distributed:** $${totalValue}
• **BNB Price:** $${stats.bnbPrice}
• **Completion:** ${stats.percentageClaimed}%

💰 **Still Available:**
• **Remaining Tokens:** ${remainingTokens} ZUCKA
• **Remaining Value:** $${remainingValue}K+
• **Your Allocation:** 1,500 ZUCKA ($75)

🚀 **How to Claim Your Share:**
1️⃣ Visit: www.zuckabot.xyz
2️⃣ Connect wallet & complete social tasks
3️⃣ Initiate claim & wait 10 minutes
4️⃣ Finalize & receive tokens instantly!

📅 **PancakeSwap Launch:** October 15, 2025
💎 **Projected Price:** $0.05 per ZUCKA

⚡ *Stats updated in real-time from smart contract*
🔗 **Claim yours:** www.zuckabot.xyz`
  }

  async startPeriodicUpdates() {
    // The bot-marketing.js now handles all message timing and statistics
    console.log("[v0] Periodic stats updates disabled - handled by bot-marketing.js")

    // Only keep the onClaimFinalized method for instant updates when claims happen
    // No more automatic 30-minute intervals that conflict with the marketing schedule
  }

  stopPeriodicUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval)
      this.updateInterval = null
    }
  }

  async onClaimFinalized(userAddress, claimAmount, freshStats = null) {
    try {
      let stats = freshStats

      // If no fresh stats provided, fetch them
      if (!stats) {
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats`)
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.stats) {
            stats = data.stats
          }
        }
      }

      if (stats) {
        // Send immediate update with fresh stats
        await this.sendStatsUpdate(stats)

        // Send celebration message with current stats
        const celebrationMessage = `🎉 **New Claim Completed!** 🎉

💰 **${claimAmount} ZUCKA tokens** just claimed!
🏆 **Total claims now:** ${stats.currentClaims.toLocaleString()}
📈 **Total distributed:** ${stats.claimedTokens.toLocaleString()} ZUCKA
💵 **Value distributed:** $${(stats.claimedTokens * 0.05).toFixed(2)}
📊 **Pool completion:** ${stats.percentageClaimed}%

🚀 **Your turn next?**
• Visit: www.zuckabot.xyz
• Claim your 1,500 ZUCKA ($75)
• Join ${stats.currentClaims.toLocaleString()}+ successful claimants!

⏰ **Don't wait - limited giveaway pool!**`

        if (this.channelId) {
          await this.bot.sendMessage(this.channelId, celebrationMessage, {
            parse_mode: "Markdown",
            disable_web_page_preview: true,
            reply_markup: {
              inline_keyboard: [[{ text: "🎯 Claim Your 1,500 ZUCKA", url: "https://www.zuckabot.xyz" }]],
            },
          })
        }

        if (this.groupId) {
          await this.bot.sendMessage(this.groupId, celebrationMessage, {
            parse_mode: "Markdown",
            disable_web_page_preview: true,
            reply_markup: {
              inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
            },
          })
        }

        console.log(`[v0] Claim celebration sent for ${userAddress} with fresh stats`)
      }
    } catch (error) {
      console.error("[v0] Failed to send claim celebration:", error)
    }
  }

  async sendInitiatedClaimUpdate(userAddress, claimAmount, stats) {
    try {
      const message = `⏰ **Claim Initiated!** ⏰

🎯 **Claim in Progress:**
• **Amount:** ${claimAmount} ZUCKA ($${(Number.parseInt(claimAmount) * 0.05).toFixed(2)})
• **Status:** 10-minute verification period started
• **Next Step:** Finalize after countdown ends

📊 **Current Stats:**
• **Total Claims:** ${stats.currentClaims.toLocaleString()}
• **Tokens Distributed:** ${stats.claimedTokens.toLocaleString()} ZUCKA
• **Pool Completion:** ${stats.percentageClaimed}%

🚀 **Ready to claim yours?**
Visit: www.zuckabot.xyz`

      if (this.channelId) {
        await this.bot.sendMessage(this.channelId, message, {
          parse_mode: "Markdown",
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [[{ text: "🎯 Start Your Claim", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }

      console.log(`[v0] Initiated claim update sent for ${userAddress}`)
    } catch (error) {
      console.error("[v0] Failed to send initiated claim update:", error)
    }
  }
}

module.exports = { TelegramStatsUpdater }
