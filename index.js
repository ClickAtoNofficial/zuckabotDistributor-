import { bot, logActivity } from "./bot.js"
import "./moderation.js"
import "./welcome.js"
import "./commands.js"
import "./analytics.js"
import "./dapp-integration.js"
import { startStatsMonitoring } from "./bot-stats-updater.js"
import { startWebhookServer } from "./webhook-integration.js"

// Environment variables validation
const requiredEnvVars = ["TELEGRAM_BOT_TOKEN"]
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar])

if (missingEnvVars.length > 0) {
  console.error("Missing required environment variables:", missingEnvVars.join(", "))
  console.error("Please set the following environment variables:")
  console.error("- TELEGRAM_BOT_TOKEN: Your Telegram bot token from @BotFather")
  console.error("- ADMIN_IDS: Comma-separated list of admin user IDs (optional)")
  console.error("- CHANNEL_ID: Your Telegram channel ID (optional)")
  console.error("- GROUP_ID: Your Telegram group ID (optional)")
  console.error("- WEBHOOK_PORT: Port for webhook server (optional)")
  process.exit(1)
}

// Graceful shutdown handling
process.once("SIGINT", () => {
  logActivity("SHUTDOWN", "Bot shutting down (SIGINT)")
  bot.stop("SIGINT")
})

process.once("SIGTERM", () => {
  logActivity("SHUTDOWN", "Bot shutting down (SIGTERM)")
  bot.stop("SIGTERM")
})

// Error handling
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason)
  logActivity("UNHANDLED_REJECTION", reason.toString())
})

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error)
  logActivity("UNCAUGHT_EXCEPTION", error.message)
  process.exit(1)
})

// Start the bot
async function startBot() {
  try {
    await bot.launch()
    console.log("🤖 Zuckabot Community Manager started successfully!")
    console.log("📊 Features enabled:")
    console.log("  ✅ Auto-moderation")
    console.log("  ✅ Welcome messages")
    console.log("  ✅ Command system")
    console.log("  ✅ Analytics tracking")
    console.log("  ✅ dApp integration")
    console.log("  ✅ Real-time stats monitoring")
    console.log("  ✅ Webhook integration")
    console.log("")
    console.log("🔧 Available commands:")
    console.log("  /help - Show all commands")
    console.log("  /stats - Community statistics")
    console.log("  /moderation - Moderation settings (admin)")
    console.log("  /analytics - Detailed analytics (admin)")
    console.log("  /updatestats - Update live statistics (admin)")
    console.log("  /updatechannel - Update channel stats (admin)")
    console.log("")

    startStatsMonitoring()
    startWebhookServer(process.env.WEBHOOK_PORT || 3001)

    logActivity("BOT_STARTED", "Zuckabot Community Manager online with all features")
  } catch (error) {
    console.error("Failed to start bot:", error)
    logActivity("STARTUP_ERROR", error.message)
    process.exit(1)
  }
}

startBot()
