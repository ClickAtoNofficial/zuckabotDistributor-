const { marketingMessages, getRandomPromoMessage, getUrgencyMessage } = require("./marketing-messages")

class PeriodicPromotions {
  constructor(bot) {
    this.bot = bot
    this.channelId = process.env.CHANNEL_ID
    this.groupId = process.env.GROUP_ID
    this.isRunning = false
  }

  async sendWelcomeMessage() {
    const welcomeMessage = `🤖 **Welcome to ZuckaBot Official!** 🤖

🎉 **You've joined the future of AI-powered cryptocurrency!**

💰 **INSTANT REWARD: Claim 1,500 ZUCKA Tokens ($75 Value)**

🚀 **How to Claim Your FREE Tokens:**
1️⃣ Visit: www.zuckabot.xyz
2️⃣ Connect your wallet (MetaMask/Trust Wallet)
3️⃣ Complete social media tasks (2 minutes)
4️⃣ Initiate claim & wait 10 minutes
5️⃣ Finalize claim & receive tokens instantly!

📊 **ZuckaBot Stats:**
• 200M ZUCKA giveaway pool
• $0.05 projected launch price
• PancakeSwap listing: October 15, 2025
• 32,000+ successful claims already!

🔗 **Official Links:**
• Website: www.zuckabot.xyz
• Twitter: @zuckabottoken
• Community: https://t.me/+7RoqrUrbdcY5ZDg0

⚡ **Don't wait - claim your FREE $75 now!**`

    try {
      await this.bot.sendMessage(this.channelId, welcomeMessage, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
              { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
            ],
            [
              { text: "🐦 Follow Twitter", url: "https://x.com/zuckabottoken" },
              { text: "📘 Like Facebook", url: "https://web.facebook.com/profile.php?id=61579580776149" },
            ],
          ],
        },
      })

      // Also send to group if available
      if (this.groupId) {
        await this.bot.sendMessage(this.groupId, welcomeMessage, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }
    } catch (error) {
      console.error("Failed to send welcome message:", error)
    }
  }

  async sendShareAndClaimMessage() {
    const shareMessages = [
      `🔥 **SHARE & EARN TOGETHER!** 🔥

💡 **How to maximize your ZUCKA experience:**
1️⃣ Claim your 1,500 ZUCKA ($75) at www.zuckabot.xyz
2️⃣ **Share to 5 friends or channels** 📤
3️⃣ **Follow our Facebook page** 📘
4️⃣ **Follow us on X (Twitter)** 🐦
5️⃣ **Head to our website for instant claim** 🌐
6️⃣ **Transfer tokens to your wallet** 💰

🎯 **Professional Sharing Strategy:**
• Share in crypto communities & DeFi groups
• Post on your social media with #ZuckaBot
• Email crypto-interested friends
• Share in meme token channels
• Recommend to family members interested in crypto

💬 **Share in these groups:**
• Crypto Telegram communities
• DeFi discussion groups  
• Meme token channels
• Your personal networks
• Facebook crypto groups

🚀 **The more we grow, the stronger ZUCKA becomes!**
🔗 Claim: www.zuckabot.xyz`,

      `📢 **PROFESSIONAL SHARING GUIDE** 📢

🎁 **Help Others Discover FREE $75 Worth of ZUCKA!**

📋 **Complete Sharing Checklist:**
✅ **Share to 5 friends or channels**
✅ **Like our Facebook page**: https://web.facebook.com/profile.php?id=61579580776149
✅ **Follow us on X**: https://x.com/zuckabottoken
✅ **Visit our website**: www.zuckabot.xyz
✅ **Complete instant claim process**
✅ **Transfer tokens to your wallet**

💰 **Each person you help = $75 in their pocket!**

🎯 **Professional Message Template:**
"🚀 Just discovered ZuckaBot - they're giving away FREE $75 worth of ZUCKA tokens! No purchase needed, just social verification. Check it out: www.zuckabot.xyz #FreeCrypto #ZuckaBot"

🔗 Share: www.zuckabot.xyz
💬 Community: https://t.me/+7RoqrUrbdcY5ZDg0`,

      `⚡ **VIRAL SHARING CAMPAIGN** ⚡

🌟 **Be a ZuckaBot Ambassador & Help Others:**

📱 **Step-by-Step Sharing Process:**
1️⃣ **Share to 5 friends/channels** - Spread the word!
2️⃣ **Like our Facebook page** - Stay updated!
3️⃣ **Follow us on X (Twitter)** - Get latest news!
4️⃣ **Visit www.zuckabot.xyz** - Start claiming!
5️⃣ **Complete instant claim** - Get your tokens!
6️⃣ **Transfer to wallet** - Secure your ZUCKA!

🎯 **Best Places to Share:**
📱 Twitter/X with hashtags #ZuckaBot #FreeCrypto
💬 Telegram crypto groups
📘 Facebook crypto communities
🎮 Discord servers
📧 Email to crypto friends
💼 LinkedIn crypto networks

💎 **Your Impact Matters:**
Every share helps someone discover FREE money and grows our community before the PancakeSwap launch!

🔗 Share this: www.zuckabot.xyz
🚀 Join us: https://t.me/+7RoqrUrbdcY5ZDg0`,
    ]

    const randomMessage = shareMessages[Math.floor(Math.random() * shareMessages.length)]

    try {
      await this.bot.sendMessage(this.channelId, randomMessage, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
              { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
            ],
            [
              {
                text: "🐦 Share on X",
                url: "https://x.com/intent/tweet?text=🚀%20Just%20claimed%20FREE%201,500%20ZUCKA%20tokens%20($75)!%20Get%20yours%20at%20www.zuckabot.xyz%20%23ZuckaBot%20%23FreeCrypto",
              },
              { text: "📢 Official Channel", url: "https://t.me/zuckabotofficial/1" },
            ],
          ],
        },
      })

      // Also send to group
      if (this.groupId) {
        await this.bot.sendMessage(this.groupId, randomMessage, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }
    } catch (error) {
      console.error("Failed to send share message:", error)
    }
  }

  async sendClaimReminder() {
    const claimReminders = [
      `⏰ **CLAIM REMINDER: Don't Miss Your FREE $75!** ⏰

🎯 **Still haven't claimed your 1,500 ZUCKA tokens?**

✅ **Quick Claim Process (5 minutes):**
• Visit www.zuckabot.xyz
• Connect wallet
• Complete social tasks
• Initiate & finalize claim
• Receive tokens instantly!

💰 **Value: $75 USD (1,500 ZUCKA × $0.05)**
🚀 **PancakeSwap listing coming soon!**

Don't let FREE money slip away! 🔥`,

      `🚨 **FINAL CALL: Claim Your ZUCKA Tokens!** 🚨

⚠️ **Giveaway Status: Still Active but Limited Time!**

📊 **Current Stats:**
• 32,000+ successful claims
• 19M+ tokens distributed  
• $950K+ in value given away
• Your turn: 1,500 ZUCKA waiting!

🔗 **Claim Now:** www.zuckabot.xyz
💬 **Need Help?** https://t.me/+7RoqrUrbdcY5ZDg0

Time is ticking! ⏰`,

      `💎 **EXCLUSIVE: 1,500 ZUCKA Tokens Reserved for You!** 💎

🎁 **Personal Allocation Status: UNCLAIMED**

⚡ **Instant Claim Available:**
• No purchase required
• No hidden fees
• Just social media verification
• 10-minute security wait
• Tokens transfer automatically

🚀 **Why Claim Now?**
• $75 value at launch price
• PancakeSwap listing confirmed
• Limited giveaway pool
• First-come, first-served

🔗 **Secure Your Tokens:** www.zuckabot.xyz`,
    ]

    const randomReminder = claimReminders[Math.floor(Math.random() * claimReminders.length)]

    try {
      await this.bot.sendMessage(this.channelId, randomReminder, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[{ text: "🚀 Claim 1,500 ZUCKA Now!", url: "https://www.zuckabot.xyz" }]],
        },
      })

      // Also send to group
      if (this.groupId) {
        await this.bot.sendMessage(this.groupId, randomReminder, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }
    } catch (error) {
      console.error("Failed to send claim reminder:", error)
    }
  }

  async sendCommunityGrowthMessage() {
    const growthMessages = [
      `📈 **ZUCKA COMMUNITY GROWING FAST!** 📈

🎯 **Latest Milestones:**
• 32,000+ token claims completed
• 19M+ ZUCKA tokens distributed
• $950,000+ in value given away
• Growing by 1,000+ members daily!

🚀 **What's Next?**
• PancakeSwap listing: October 15, 2025
• LP injection & trading begins
• Price discovery phase
• Moon mission starts! 🌙

💰 **Still Available:**
• 1,500 ZUCKA per wallet ($75 value)
• Simple social media verification
• Instant token transfer

🔗 **Join the Movement:** www.zuckabot.xyz`,

      `🌟 **ZUCKA ECOSYSTEM UPDATE** 🌟

🤖 **AI-Powered Innovation:**
• Smart contract verified on BSCScan
• Automated token distribution
• Security-first approach
• Community-driven growth

📊 **Impressive Numbers:**
• 200M total giveaway pool
• 32,000+ successful claims
• 181M tokens still available
• $9M+ potential value remaining

🎁 **Your Opportunity:**
Don't miss out on FREE $75 worth of ZUCKA tokens!

🔗 **Claim Yours:** www.zuckabot.xyz`,
    ]

    const randomGrowthMessage = growthMessages[Math.floor(Math.random() * growthMessages.length)]

    try {
      await this.bot.sendMessage(this.channelId, randomGrowthMessage, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
              { text: "📊 View Stats", url: "https://www.zuckabot.xyz" },
            ],
          ],
        },
      })

      if (this.groupId) {
        await this.bot.sendMessage(this.groupId, randomGrowthMessage, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }
    } catch (error) {
      console.error("Failed to send community growth message:", error)
    }
  }

  startPeriodicPromotions() {
    if (this.isRunning) return
    this.isRunning = true

    this.sendWelcomeMessage()

    // Send welcome messages every 2 hours for new members
    setInterval(
      () => {
        this.sendWelcomeMessage()
      },
      2 * 60 * 60 * 1000,
    )

    setTimeout(
      () => {
        this.sendShareAndClaimMessage()
        setInterval(
          () => {
            this.sendShareAndClaimMessage()
          },
          3 * 60 * 60 * 1000,
        )
      },
      2 * 60 * 1000, // 2 minutes instead of 30 minutes
    )

    setTimeout(
      () => {
        this.sendClaimReminder()
        setInterval(
          () => {
            this.sendClaimReminder()
          },
          4 * 60 * 60 * 1000,
        )
      },
      4 * 60 * 1000, // 4 minutes instead of 1 hour
    )

    setTimeout(
      () => {
        this.sendCommunityGrowthMessage()
        setInterval(
          () => {
            this.sendCommunityGrowthMessage()
          },
          5 * 60 * 60 * 1000,
        )
      },
      6 * 60 * 1000, // 6 minutes instead of 90 minutes
    )

    setTimeout(
      () => {
        const promo = getRandomPromoMessage()
        this.bot.sendMessage(this.channelId, `${promo.title}\n\n${promo.text}`, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [
                { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
                { text: "💬 Join Group", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
              ],
            ],
          },
        })

        setInterval(
          () => {
            const promo = getRandomPromoMessage()
            this.bot.sendMessage(this.channelId, `${promo.title}\n\n${promo.text}`, {
              parse_mode: "Markdown",
              reply_markup: {
                inline_keyboard: [
                  [
                    { text: "🎯 Claim Tokens", url: "https://www.zuckabot.xyz" },
                    { text: "💬 Join Group", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
                  ],
                ],
              },
            })

            // Also send to group
            if (this.groupId) {
              this.bot.sendMessage(this.groupId, `${promo.title}\n\n${promo.text}`, {
                parse_mode: "Markdown",
                reply_markup: {
                  inline_keyboard: [[{ text: "🚀 Claim FREE $75 Now!", url: "https://www.zuckabot.xyz" }]],
                },
              })
            }
          },
          6 * 60 * 60 * 1000,
        )
      },
      8 * 60 * 1000, // 8 minutes instead of 2 hours
    )

    console.log("Periodic promotions started successfully!")
    console.log("📢 Welcome messages: Every 2 hours")
    console.log("📤 Share messages: Every 3 hours (starts in 2 min)")
    console.log("⏰ Claim reminders: Every 4 hours (starts in 4 min)")
    console.log("📈 Growth messages: Every 5 hours (starts in 6 min)")
    console.log("🎯 Promotional messages: Every 6 hours (starts in 8 min)")
  }

  stopPeriodicPromotions() {
    this.isRunning = false
  }
}

module.exports = PeriodicPromotions
