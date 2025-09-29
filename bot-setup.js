const TelegramBot = require("node-telegram-bot-api")
const PeriodicPromotions = require("./periodic-promotions")
const { TelegramStatsUpdater } = require("./telegram-stats-updater")

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true })

// Initialize promotional system
const promotions = new PeriodicPromotions(bot)

// Initialize stats updater
const statsUpdater = new TelegramStatsUpdater()

// Start periodic promotions
promotions.startPeriodicPromotions()

// Start periodic stats updates
statsUpdater.startPeriodicUpdates()

console.log("ZuckaBot Telegram system started successfully!")
console.log("- Periodic promotions: Active")
console.log("- Real-time stats updates: Active")
console.log("- Welcome messages: Active")

// Handle bot commands
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id
  const welcomeMessage = `🤖 **Welcome to ZuckaBot!** 🤖

🎉 **Claim Your FREE 1,500 ZUCKA Tokens ($75 Value)**

🚀 **Quick Steps:**
1️⃣ Visit: www.zuckabot.xyz
2️⃣ Connect MetaMask/Trust Wallet
3️⃣ Complete social tasks (2 minutes)
4️⃣ Initiate claim & wait 10 minutes
5️⃣ Finalize & receive tokens instantly!

💰 **Why ZuckaBot?**
• AI-powered blockchain innovation
• 200M token giveaway pool
• PancakeSwap launch: October 15, 2025
• Projected price: $0.05 per ZUCKA

🔗 **Start claiming:** www.zuckabot.xyz`

  bot.sendMessage(chatId, welcomeMessage, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🎯 Claim 1,500 ZUCKA", url: "https://www.zuckabot.xyz" },
          { text: "💬 Join Community", url: "https://t.me/+7RoqrUrbdcY5ZDg0" },
        ],
      ],
    },
  })
})

bot.onText(/\/stats/, async (msg) => {
  const chatId = msg.chat.id

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/stats`)
    if (response.ok) {
      const data = await response.json()
      if (data.success && data.stats) {
        const message = statsUpdater.formatStatsMessage(data.stats)
        bot.sendMessage(chatId, message, {
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [[{ text: "🚀 Claim Your Tokens", url: "https://www.zuckabot.xyz" }]],
          },
        })
      }
    }
  } catch (error) {
    bot.sendMessage(chatId, "❌ Unable to fetch current stats. Please try again later.")
  }
})

bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id
  const helpMessage = `🤖 **ZuckaBot Commands** 🤖

/start - Welcome message & claim instructions
/stats - View live giveaway statistics  
/help - Show this help message

🎯 **How to Claim FREE $75:**
1. Visit www.zuckabot.xyz
2. Connect your wallet (MetaMask/Trust Wallet recommended)
3. Complete social media verification
4. Initiate claim & wait 10 minutes
5. Finalize claim & receive 1,500 ZUCKA instantly!

💡 **Tips:**
• Use MetaMask or Trust Wallet browser for best experience
• Claims are instant after finalization
• Social tasks must be completed first
• Each wallet can claim once

🔗 **Official Links:**
• Website: www.zuckabot.xyz
• Twitter: @zuckabottoken
• Community: https://t.me/+7RoqrUrbdcY5ZDg0`

  bot.sendMessage(chatId, helpMessage, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [[{ text: "🚀 Start Claiming", url: "https://www.zuckabot.xyz" }]],
    },
  })
})

module.exports = { bot, promotions, statsUpdater }
