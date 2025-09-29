const { marketingMessages, getRandomPromoMessage, getUrgencyMessage } = require("./marketing-messages")

class BotMarketing {
  constructor(bot) {
    this.bot = bot
    this.channelId = process.env.CHANNEL_ID
    this.groupId = process.env.GROUP_ID
    this.messageQueue = []
    this.isProcessingQueue = false
    this.promoScheduleActive = false
    this.lastPromoTime = 0
    this.promoInterval = 2 * 60 * 60 * 1000 // Exactly 2 hours
    this.urgencyInterval = 3 * 60 * 60 * 1000 // 3 hours for urgency messages
    this.retryAttempts = 3
    this.retryDelay = 5000 // 5 seconds
    this.statsInterval = 30 * 60 * 1000 // 30 minutes for stats updates
  }

  async sendWelcomeMessage(chatId, isFirstTime = false) {
    try {
      let claimedCount = "0"
      let claimedValue = "$0"

      try {
        const apiUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
        const response = await fetch(`${apiUrl}/api/stats?t=${Date.now()}`)

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.stats) {
            claimedCount = data.stats.currentClaims.toLocaleString()
            const claimedValueNum = Math.floor((data.stats.claimedTokens * 0.05) / 1000) * 1000
            claimedValue = "$" + (claimedValueNum / 1000).toFixed(0) + "K"
          }
        }
      } catch (error) {
        console.log("[v0] Using fallback stats in welcome message:", error.message)
      }

      const welcomeText = `Welcome to ZuckaBot

Thank you for joining our community. We're building the next generation of AI-powered cryptocurrency, and you're here at the beginning.

<b>Your Instant Reward</b>
Claim 1,500 ZUCKA tokens (valued at $75) as a welcome bonus.

<b>How to Claim</b>
1. Visit www.zuckabot.xyz
2. Connect your wallet (MetaMask or Trust Wallet)
3. Complete the verification tasks (takes ~2 minutes)
4. Initiate your claim and wait 10 minutes for security processing
5. Finalize your claim to receive tokens instantly

<b>Current Giveaway Status</b>
• Total Distribution Pool: 200M ZUCKA
• Projected Launch Price: $0.05 per token
• PancakeSwap Listing: October 15, 2025
• Successful Claims: ${claimedCount}
• Total Value Distributed: ${claimedValue}

<b>Official Resources</b>
Website: www.zuckabot.xyz
Twitter: @zuckabottoken
Community: https://t.me/+7RoqrUrbdcY5ZDg0

Your tokens are waiting. Start your claim process now and join thousands of early adopters securing their position before the public launch.`

      const result = await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(chatId, welcomeText, {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                { text: "Claim Tokens", url: "https://www.zuckabot.xyz" },
                { text: "Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
              ],
              [
                { text: "Follow on X", url: "https://x.com/zuckabottoken" },
                { text: "View Channel", url: "https://t.me/zuckabotofficial/1" },
              ],
            ],
          },
        })
      })

      console.log(`[v0] Welcome message sent successfully to ${chatId}`)

      if (!this.promoScheduleActive) {
        this.startPromoSchedule()
      }

      return result
    } catch (error) {
      console.error("Failed to send welcome message:", error)
      throw error
    }
  }

  async sendPromoToChannel() {
    try {
      const promoMessages = [
        `🚀 **MASSIVE ZUCKA GIVEAWAY LIVE!** 🚀

💥 200M ZUCKA tokens available for FREE claim!
💰 Get 1,500 ZUCKA ($75 value) instantly!

🔥 **Why claim now?**
✅ Smart contract secured transfers
✅ 10-minute anti-bot protection  
✅ PancakeSwap launch confirmed
✅ Real USD value ($0.05/token)

⚡ **Quick Steps:**
1️⃣ Visit www.zuckabot.xyz
2️⃣ Connect wallet
3️⃣ Complete social tasks
4️⃣ Claim 1,500 ZUCKA instantly!

🚨 Limited time - Don't miss FREE money!`,

        `💎 **JOIN 30,000+ ZUCKA CLAIMERS!** 💎

🎯 **Live Giveaway Stats:**
• Total Pool: 200M ZUCKA
• Individual Reward: 1,500 ZUCKA
• USD Value: $75 per claim
• Status: 🟢 ACTIVE NOW

🔥 **What makes ZuckaBot special?**
• Verified smart contract security
• Instant wallet transfers
• Pre-launch advantage
• Community-driven project

🚀 **Claim your share:** www.zuckabot.xyz
💬 **Join discussion:** Stay in this group!
📢 **Get updates:** @zuckabotofficial

⏰ Act fast - Giveaway won't last forever!`,

        `🔥 **FINAL CALL: FREE ZUCKA TOKENS!** 🔥

⚠️ **Don't be the one who missed out!**

📊 **Giveaway Progress:**
• 19M+ tokens already claimed
• $950K+ value distributed
• 100% successful transfers
• Zero failed transactions

💰 **Your Reward Waiting:**
• 1,500 ZUCKA tokens
• $75 USD value
• Instant transfer
• No fees, no catches

🎯 **Claim Process:**
1️⃣ www.zuckabot.xyz
2️⃣ Connect wallet
3️⃣ Social verification
4️⃣ Receive tokens!

🚨 Time is running out - Claim NOW!`,
      ]

      const randomPromo = promoMessages[Math.floor(Math.random() * promoMessages.length)]

      await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(this.channelId, randomPromo, {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                { text: "🚀 Claim Now", url: "https://www.zuckabot.xyz" },
                { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
              ],
              [
                { text: "🐦 Follow X", url: "https://x.com/zuckabottoken" },
                { text: "📢 Share Channel", url: "https://t.me/share/url?url=https://t.me/zuckabotofficial" },
              ],
            ],
          },
        })
      })

      console.log("[v0] Text-only promotional message sent to channel successfully")
      this.lastPromoTime = Date.now()
    } catch (error) {
      console.error("Failed to send promo to channel:", error)
    }
  }

  async sendPromoToGroup(chatId = null) {
    try {
      const targetChatId = chatId || this.groupId

      const promoMessages = [
        `🚀 **MASSIVE ZUCKA GIVEAWAY LIVE!** 🚀

💥 200M ZUCKA tokens available for FREE claim!
💰 Get 1,500 ZUCKA ($75 value) instantly!

🔥 **Why claim now?**
✅ Smart contract secured transfers
✅ 10-minute anti-bot protection
✅ PancakeSwap launch confirmed
✅ Real USD value ($0.05/token)

⚡ **Quick Steps:**
1️⃣ Visit www.zuckabot.xyz
2️⃣ Connect wallet
3️⃣ Complete social tasks
4️⃣ Claim 1,500 ZUCKA instantly!

🚨 Limited time - Don't miss FREE money!`,

        `💎 **JOIN 30,000+ ZUCKA CLAIMERS!** 💎

🎯 **Live Giveaway Stats:**
• Total Pool: 200M ZUCKA
• Individual Reward: 1,500 ZUCKA
• USD Value: $75 per claim
• Status: 🟢 ACTIVE NOW

🔥 **What makes ZuckaBot special?**
• Verified smart contract security
• Instant wallet transfers
• Pre-launch advantage
• Community-driven project

🚀 **Claim your share:** www.zuckabot.xyz
💬 **Join discussion:** Stay in this group!
📢 **Get updates:** @zuckabotofficial

⏰ Act fast - Giveaway won't last forever!`,
      ]

      const randomPromo = promoMessages[Math.floor(Math.random() * promoMessages.length)]

      const result = await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(targetChatId, randomPromo, {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
                { text: "📢 Join Channel", url: "https://t.me/zuckabotofficial" },
              ],
              [
                { text: "💬 Share Group", url: "https://t.me/share/url?url=https://t.me/+7RoqrUrbdcY5ZDg0" },
                { text: "🐦 Follow Twitter", url: "https://x.com/zuckabottoken" },
              ],
            ],
          },
        })
      })

      console.log(`[v0] Promotional message sent to ${targetChatId} successfully`)
      return result
    } catch (error) {
      console.error("Failed to send promo to group:", error)
      throw error
    }
  }

  async sendUrgencyMessage(chatId) {
    try {
      const urgencyMessages = [
        `🚨 **URGENT: ZUCKA Giveaway Ending Soon!** 🚨

⏰ **Limited spots remaining!**
💰 FREE $75 worth of ZUCKA tokens
🔥 Over 32,000 claims already made!
📈 Token value increasing daily!

⚠️ **Don't be the one who missed out on FREE money!**

🚀 Last chance: www.zuckabot.xyz`,

        `⚡ **BREAKING: ZUCKA Tokens Flying Off the Shelf!** ⚡

📊 **Live Stats:**
• 19M+ tokens claimed (9.5% of total pool)
• $955K+ value distributed
• Community growing by 1000+ daily
• 100% successful transfer rate

💎 **Your share: 1,500 ZUCKA ($75)**

🔥 Join thousands who already claimed!
🔗 www.zuckabot.xyz`,

        `⏰ **TIME SENSITIVE: Free Money Alert!** ⏰

🎯 **200M ZUCKA Giveaway Status: ACTIVE**
💰 Individual reward: $75 USD value
⚡ Instant smart contract transfers
🔒 10-minute security countdown

🚨 **This won't last forever!**
Thousands claiming daily - secure yours now!

🚀 Claim immediately: www.zuckabot.xyz`,
      ]

      const randomUrgency = urgencyMessages[Math.floor(Math.random() * urgencyMessages.length)]

      await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(chatId, randomUrgency, {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[{ text: "⚡ Claim Before It's Too Late!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      })

      console.log("[v0] Text-only urgency message sent successfully")
    } catch (error) {
      console.error("[v0] Failed to send urgency message:", error)
    }
  }

  async sendLiveStatisticsToChannel() {
    try {
      console.log("[v0] Fetching live statistics for channel...")

      const apiUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      const response = await fetch(`${apiUrl}/api/stats?t=${Date.now()}`)

      console.log("[v0] Stats API response status:", response.status)

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`)
      }

      const data = await response.json()
      console.log("[v0] Stats API data:", data)

      if (data.success && data.stats) {
        const stats = data.stats
        const statsMessage = `📊 LIVE GIVEAWAY STATISTICS

🎯 Total Pool: ${stats.totalPool.toLocaleString()} ZUCKA
💰 Claimed: ${stats.claimedTokens.toLocaleString()} ZUCKA (${stats.percentageClaimed}%)
🔥 Remaining: ${stats.remainingTokens.toLocaleString()} ZUCKA
👥 Claims Made: ${stats.currentClaims.toLocaleString()}
⚡ Claims Left: ${stats.remainingClaims?.toLocaleString() || "N/A"}

💎 Individual Reward: ${stats.individualReward.toLocaleString()} ZUCKA ($75)
⏰ Status: 🟢 ACTIVE

🚀 Claim Now: www.zuckabot.xyz

Updated: ${new Date().toLocaleString()}`

        await this.sendMessageWithRetry(async () => {
          return await this.bot.sendMessage(this.channelId, statsMessage, {
            parse_mode: "HTML",
            reply_markup: {
              inline_keyboard: [[{ text: "🎯 Claim Your Tokens", url: "https://www.zuckabot.xyz" }]],
            },
          })
        })

        console.log("[v0] Live statistics sent to channel successfully")
      } else {
        console.error("[v0] Invalid stats API response:", data)
      }
    } catch (error) {
      console.error("[v0] Failed to send live statistics:", error)
    }
  }

  async sendBonusChallengeMessage(chatId = null) {
    try {
      const targetChatId = chatId || this.channelId

      const bonusChallengeMessage = `🚀 <b>Zuckabot Pre-Launch Bonus Challenge</b> 🚀

💰 Claim your 1,500 $ZUCKA instantly… and then go further.

🏆 <b>The Top 10,000 community shillers will each win an extra 20,000 $ZUCKA at the end of the giveaway.</b>

👉 <b>How to qualify:</b>
• Share your Zuckabot meme to 5+ groups or communities (Telegram, Facebook, WhatsApp, Twitter/X, Reddit)
• Add your wallet address as the post caption or comment
• At the end of the Pre-Launch Giveaway, the Top 10,000 most active sharers will each be rewarded with 20,000 $ZUCKA

⚡ The more groups you share in, the higher your ranking.
🔥 Only the most dedicated shillers will secure the bonus!

📸 <b>Share your claimed ZUCKA token screenshot everywhere!</b>

🎯 <b>Claim now 👉</b> www.zuckabot.xyz

#Zuckabot #ZUCKA #Crypto #Giveaway #MemeArmy #FOMO`

      const result = await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(targetChatId, bonusChallengeMessage, {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
                { text: "📸 Share Screenshot", url: "https://t.me/share/url?url=https://www.zuckabot.xyz" },
              ],
              [
                { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
                { text: "🐦 Follow Twitter", url: "https://x.com/zuckabottoken" },
              ],
            ],
          },
        })
      })

      // Only try to pin if sending to channel (not individual users)
      if (!chatId && result && result.message_id && targetChatId === this.channelId) {
        try {
          await this.bot.pinChatMessage(targetChatId, result.message_id, {
            disable_notification: false,
          })
          console.log("[v0] Bonus challenge message pinned successfully")
        } catch (pinError) {
          console.error("[v0] Failed to pin bonus challenge message:", pinError)
        }
      }

      console.log(`[v0] Bonus challenge message sent to ${targetChatId} successfully`)
      return result
    } catch (error) {
      console.error("[v0] Failed to send bonus challenge message:", error)
      throw error
    }
  }

  startPromoSchedule() {
    if (this.promoScheduleActive) {
      console.log("[v0] Promotional schedule already active")
      return
    }

    this.promoScheduleActive = true
    console.log("[v0] Starting promotional marketing system...")

    setTimeout(() => {
      console.log("[v0] Sending immediate promotional messages...")
      if (this.channelId) {
        this.sendPromoToChannel()
      }
      if (this.groupId) {
        this.sendPromoToGroup()
      }
    }, 8000) // 8 seconds after welcome message (after stats and bonus challenge)

    const statsInterval = setInterval(
      () => {
        console.log("[v0] Sending scheduled statistics update...")
        this.sendLiveStatisticsToChannel()
      },
      10 * 60 * 1000,
    ) // Every 10 minutes

    const channelPromoInterval = setInterval(
      () => {
        console.log("[v0] Sending scheduled channel promotional message...")
        if (this.channelId) {
          this.sendPromoToChannel()
        }
      },
      90 * 60 * 1000, // Every 1.5 hours
    )

    const groupPromoInterval = setInterval(
      () => {
        console.log("[v0] Sending scheduled group promotional message...")
        if (this.groupId) {
          this.sendPromoToGroup()
        }
      },
      90 * 60 * 1000, // Every 1.5 hours
    )

    const urgencyInterval = setInterval(
      () => {
        console.log("[v0] Sending urgency marketing messages...")
        if (this.channelId) {
          this.sendUrgencyMessage(this.channelId)
        }
        if (this.groupId) {
          setTimeout(() => {
            this.sendUrgencyMessage(this.groupId)
          }, 5000) // 5 second delay between channel and group
        }
      },
      2 * 60 * 60 * 1000, // Every 2 hours
    )

    this.intervals = {
      stats: statsInterval,
      channelPromo: channelPromoInterval,
      groupPromo: groupPromoInterval,
      urgency: urgencyInterval,
    }

    console.log("[v0] Promotional marketing system activated!")
    console.log("[v0] Schedule: Welcome first → Promo after 8s → Stats every 10min → Promos every 1.5 hours")
  }

  async sendMessageWithRetry(sendFunction, attempts = this.retryAttempts) {
    for (let i = 0; i < attempts; i++) {
      try {
        const result = await sendFunction()
        return result
      } catch (error) {
        console.error(`Message send attempt ${i + 1} failed:`, error.message)
        if (i === attempts - 1) throw error
        await new Promise((resolve) => setTimeout(resolve, this.retryDelay * (i + 1)))
      }
    }
  }

  async queueMessage(messageData) {
    if (messageData.priority === "high") {
      this.messageQueue.unshift(messageData) // Add to front of queue
    } else {
      this.messageQueue.push(messageData) // Add to end of queue
    }

    // Process queue immediately if not already processing
    if (!this.isProcessingQueue) {
      setTimeout(() => this.processMessageQueue(), 100)
    }
  }

  async sendMessage(messageData) {
    const { chatId, type, content, options } = messageData

    switch (type) {
      case "photo":
        return await this.bot.sendPhoto(chatId, content.image, {
          caption: content.text,
          parse_mode: content.parseMode || "HTML",
          reply_markup: options?.reply_markup,
        })
      case "text":
        return await this.bot.sendMessage(chatId, content.text, {
          parse_mode: content.parseMode || "HTML",
          reply_markup: options?.reply_markup,
          disable_web_page_preview: options?.disable_web_page_preview,
        })
      default:
        throw new Error(`Unknown message type: ${type}`)
    }
  }

  async sendLiveStatistics(chatId, contractStats) {
    try {
      const totalPool = 200000000 // 200M ZUCKA
      const claimedTokens = contractStats?.tokensDistributed || 57000
      const remainingTokens = totalPool - claimedTokens
      const claimedPercentage = ((claimedTokens / totalPool) * 100).toFixed(1)
      const totalClaims = contractStats?.totalClaims || 38
      const remainingClaims = Math.floor(remainingTokens / 1500) // 1500 ZUCKA per claim
      const individualReward = 1500
      const rewardValue = 75 // $75 value

      const statsMessage = `📊 <b>LIVE GIVEAWAY STATISTICS</b>

🎯 <b>Total Pool:</b> ${totalPool.toLocaleString()} ZUCKA
💰 <b>Claimed:</b> ${claimedTokens.toLocaleString()} ZUCKA (${claimedPercentage}%)
🔥 <b>Remaining:</b> ${remainingTokens.toLocaleString()} ZUCKA
👥 <b>Claims Made:</b> ${totalClaims.toLocaleString()}
⚡ <b>Claims Left:</b> ${remainingClaims.toLocaleString()}

💎 <b>Individual Reward:</b> ${individualReward.toLocaleString()} ZUCKA ($${rewardValue})
⏰ <b>Status:</b> 🟢 ACTIVE

🚀 <b>Claim Now:</b> www.zuckabot.xyz

<i>Updated: ${new Date().toLocaleString()}</i>`

      const result = await this.sendMessageWithRetry(async () => {
        return await this.bot.sendMessage(chatId, statsMessage, {
          parse_mode: "HTML",
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [[{ text: "🎯 Claim Your Tokens", url: "https://www.zuckabot.xyz" }]],
          },
        })
      })

      console.log(`[v0] Live statistics sent successfully to ${chatId}`)
      return result
    } catch (error) {
      console.error("Failed to send statistics message:", error)
      throw error
    }
  }

  async processMessageQueue() {
    if (this.isProcessingQueue || this.messageQueue.length === 0) return

    this.isProcessingQueue = true
    console.log(`[v0] Processing ${this.messageQueue.length} queued messages...`)

    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift()
      try {
        await this.sendMessage(message)
        console.log(`[v0] Message sent successfully to ${message.chatId}`)
        await new Promise((resolve) => setTimeout(resolve, 1500)) // Rate limiting
      } catch (error) {
        console.error("Failed to send queued message:", error)
        // Retry once for failed messages
        if (!message.retried) {
          message.retried = true
          this.messageQueue.push(message)
        }
      }
    }

    this.isProcessingQueue = false
    console.log("[v0] Message queue processing completed")
  }

  stopPromoSchedule() {
    if (this.intervals) {
      Object.values(this.intervals).forEach((interval) => clearInterval(interval))
      this.intervals = null
    }
    this.promoScheduleActive = false
    console.log("[v0] Promotional schedule stopped")
  }
}

module.exports = BotMarketing
