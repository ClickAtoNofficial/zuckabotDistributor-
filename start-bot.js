#!/usr/bin/env node

import { bot, stats, saveStats, logActivity, CHANNEL_ID, GROUP_ID } from "./bot.js"
import "./dapp-integration.js"
import "./webhook-handler.js"
import { createWebhookHandler, WEBHOOK_CONFIG } from "./webhook-handler.js"
import { getDistributorContractReadOnly } from "./lib/web3.ts"
import http from "http"
import { URL } from "url"
import fetch from "node-fetch"

// Startup configuration
const STARTUP_CONFIG = {
  healthCheckPort: process.env.HEALTH_CHECK_PORT || 3002,
  statsUpdateInterval: 5 * 60 * 1000, // 5 minutes
  contractSyncInterval: 10 * 60 * 1000, // 10 minutes
  maxRetries: 3,
  retryDelay: 5000,
}

// Global state tracking
let isShuttingDown = false
let webhookServer = null
let healthCheckServer = null
let statsInterval = null
let contractSyncInterval = null

// Environment validation
function validateEnvironment() {
  const required = ["TELEGRAM_BOT_TOKEN"]
  const optional = ["ADMIN_IDS", "CHANNEL_ID", "GROUP_ID", "WEBHOOK_PORT", "HEALTH_CHECK_PORT"]

  console.log("🔍 Validating environment variables...")

  // Check required variables
  for (const envVar of required) {
    if (!process.env[envVar]) {
      console.error(`❌ Missing required environment variable: ${envVar}`)
      console.error(`Please set ${envVar} in your environment variables`)
      process.exit(1)
    }
    console.log(`✅ ${envVar}: configured`)
  }

  // Check optional variables
  for (const envVar of optional) {
    if (process.env[envVar]) {
      console.log(`✅ ${envVar}: ${envVar === "TELEGRAM_BOT_TOKEN" ? "***" : process.env[envVar]}`)
    } else {
      console.log(`⚠️  ${envVar}: not set (optional)`)
    }
  }

  console.log("🔍 Testing bot token validity...")
  try {
    fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getMe`)
      .then((response) => response.json())
      .then((data) => {
        if (data.ok) {
          console.log(`✅ Bot token valid - @${data.result.username}`)
        } else {
          console.error(`❌ Bot token invalid: ${data.description}`)
          process.exit(1)
        }
      })
      .catch((error) => {
        console.error(`❌ Failed to validate bot token: ${error.message}`)
      })
  } catch (error) {
    console.warn(`⚠️  Could not test bot token: ${error.message}`)
  }

  console.log("✅ Environment validation complete\n")
}

// Test blockchain connectivity
async function testBlockchainConnection() {
  console.log("🔗 Testing blockchain connectivity...")

  try {
    const contract = await getDistributorContractReadOnly()
    if (!contract) {
      throw new Error("Contract not available")
    }

    const claimAmount = await contract.CLAIM_AMOUNT()
    console.log(`✅ Blockchain connection successful`)
    console.log(`📊 Contract claim amount: ${claimAmount.toString()} wei`)
    return true
  } catch (error) {
    console.error(`❌ Blockchain connection failed: ${error.message}`)
    console.log("⚠️  Bot will continue without blockchain features")
    return false
  }
}

// Start webhook server
async function startWebhookServer() {
  return new Promise((resolve, reject) => {
    try {
      const webhookHandler = createWebhookHandler()

      webhookServer = http.createServer((req, res) => {
        if (req.method === "POST" && req.url === "/webhook") {
          let body = ""
          req.on("data", (chunk) => {
            body += chunk.toString()
          })
          req.on("end", () => {
            try {
              req.body = JSON.parse(body)
              webhookHandler(req, res)
            } catch (error) {
              res.writeHead(400, { "Content-Type": "application/json" })
              res.end(JSON.stringify({ error: "Invalid JSON" }))
            }
          })
        } else if (req.method === "GET" && req.url === "/health") {
          res.writeHead(200, { "Content-Type": "application/json" })
          res.end(
            JSON.stringify({
              status: "healthy",
              uptime: process.uptime(),
              timestamp: new Date().toISOString(),
              webhook: "active",
            }),
          )
        } else {
          res.writeHead(404, { "Content-Type": "application/json" })
          res.end(JSON.stringify({ error: "Not found" }))
        }
      })

      webhookServer.listen(WEBHOOK_CONFIG.port, () => {
        console.log(`🌐 Webhook server started on port ${WEBHOOK_CONFIG.port}`)
        console.log(`📡 Webhook endpoint: http://localhost:${WEBHOOK_CONFIG.port}/webhook`)
        resolve()
      })

      webhookServer.on("error", (error) => {
        console.error(`❌ Webhook server error: ${error.message}`)
        reject(error)
      })
    } catch (error) {
      console.error(`❌ Failed to start webhook server: ${error.message}`)
      reject(error)
    }
  })
}

// Start health check server
async function startHealthCheckServer() {
  return new Promise((resolve, reject) => {
    try {
      healthCheckServer = http.createServer((req, res) => {
        const url = new URL(req.url, `http://${req.headers.host}`)

        if (req.method === "GET" && url.pathname === "/health") {
          res.writeHead(200, { "Content-Type": "application/json" })
          res.end(
            JSON.stringify({
              status: "healthy",
              uptime: process.uptime(),
              timestamp: new Date().toISOString(),
              bot: "active",
              stats: {
                totalMembers: stats.totalMembers || 0,
                messagesProcessed: stats.messagesProcessed || 0,
                lastUpdate: stats.lastUpdate,
              },
            }),
          )
        } else if (req.method === "GET" && url.pathname === "/stats") {
          res.writeHead(200, { "Content-Type": "application/json" })
          res.end(JSON.stringify(stats))
        } else {
          res.writeHead(404, { "Content-Type": "application/json" })
          res.end(JSON.stringify({ error: "Not found" }))
        }
      })

      healthCheckServer.listen(STARTUP_CONFIG.healthCheckPort, () => {
        console.log(`🏥 Health check server started on port ${STARTUP_CONFIG.healthCheckPort}`)
        console.log(`📊 Health endpoint: http://localhost:${STARTUP_CONFIG.healthCheckPort}/health`)
        console.log(`📈 Stats endpoint: http://localhost:${STARTUP_CONFIG.healthCheckPort}/stats`)
        resolve()
      })

      healthCheckServer.on("error", (error) => {
        console.error(`❌ Health check server error: ${error.message}`)
        reject(error)
      })
    } catch (error) {
      console.error(`❌ Failed to start health check server: ${error.message}`)
      reject(error)
    }
  })
}

// Start periodic stats updates
function startStatsMonitoring() {
  console.log("📊 Starting stats monitoring...")

  statsInterval = setInterval(async () => {
    try {
      stats.messagesProcessed = (stats.messagesProcessed || 0) + 1
      await saveStats()
      logActivity("STATS_UPDATE", `Messages: ${stats.messagesProcessed}, Members: ${stats.totalMembers}`)
    } catch (error) {
      console.error("Stats update error:", error.message)
    }
  }, STARTUP_CONFIG.statsUpdateInterval)

  console.log(`✅ Stats monitoring started (${STARTUP_CONFIG.statsUpdateInterval / 1000}s interval)`)
}

// Start contract synchronization
function startContractSync() {
  console.log("🔄 Starting contract synchronization...")

  contractSyncInterval = setInterval(async () => {
    try {
      const contract = await getDistributorContractReadOnly()
      if (contract) {
        const totals = await contract.getTotals()
        const [tokensDistributed] = totals
        logActivity("CONTRACT_SYNC", `Tokens distributed: ${tokensDistributed.toString()}`)
      }
    } catch (error) {
      console.error("Contract sync error:", error.message)
    }
  }, STARTUP_CONFIG.contractSyncInterval)

  console.log(`✅ Contract sync started (${STARTUP_CONFIG.contractSyncInterval / 1000}s interval)`)
}

// Graceful shutdown handler
async function gracefulShutdown(signal) {
  if (isShuttingDown) {
    console.log("⚠️  Force shutdown requested")
    process.exit(1)
  }

  isShuttingDown = true
  console.log(`\n🛑 Received ${signal}, starting graceful shutdown...`)

  try {
    // Stop the bot
    console.log("🤖 Stopping Telegram bot...")
    await bot.stop()

    // Clear intervals
    if (statsInterval) {
      clearInterval(statsInterval)
      console.log("📊 Stats monitoring stopped")
    }

    if (contractSyncInterval) {
      clearInterval(contractSyncInterval)
      console.log("🔄 Contract sync stopped")
    }

    // Close servers
    if (webhookServer) {
      await new Promise((resolve) => {
        webhookServer.close(() => {
          console.log("🌐 Webhook server stopped")
          resolve()
        })
      })
    }

    if (healthCheckServer) {
      await new Promise((resolve) => {
        healthCheckServer.close(() => {
          console.log("🏥 Health check server stopped")
          resolve()
        })
      })
    }

    // Save final stats
    await saveStats()
    console.log("💾 Final stats saved")

    console.log("✅ Graceful shutdown complete")
    process.exit(0)
  } catch (error) {
    console.error("❌ Error during shutdown:", error.message)
    process.exit(1)
  }
}

// Main startup function
async function startBot() {
  console.log("🚀 Starting ZuckaBot...")
  console.log("=".repeat(50))

  try {
    // Validate environment
    validateEnvironment()

    console.log("🔧 Troubleshooting Info:")
    console.log(`   Node.js version: ${process.version}`)
    console.log(`   Platform: ${process.platform}`)
    console.log(`   Working directory: ${process.cwd()}`)
    console.log(`   Process ID: ${process.pid}`)
    console.log("")

    // Start servers
    console.log("🌐 Starting servers...")
    await Promise.all([startWebhookServer(), startHealthCheckServer()])

    // Start monitoring
    startStatsMonitoring()
    const blockchainConnected = await testBlockchainConnection()
    if (blockchainConnected) {
      startContractSync()
    }

    console.log("📢 Initializing marketing system...")
    try {
      const BotMarketing = await import("./bot-marketing.js")
      const marketing = new BotMarketing.default(bot)

      console.log(`[v0] CHANNEL_ID: ${CHANNEL_ID}`)
      console.log(`[v0] GROUP_ID: ${GROUP_ID}`)

      if (CHANNEL_ID) {
        console.log(`[v0] Sending welcome message to channel: ${CHANNEL_ID}`)
        await marketing.sendWelcomeMessage(CHANNEL_ID, true)
        console.log("[v0] Welcome message sent successfully")

        console.log("[v0] Starting promotional schedule...")
        marketing.startPromoSchedule()
      } else {
        console.warn("[v0] CHANNEL_ID not set - promotional messages will not be sent")
      }

      if (GROUP_ID) {
        console.log(`[v0] Group ID configured: ${GROUP_ID}`)
      } else {
        console.warn("[v0] GROUP_ID not set - group promotional messages will not be sent")
      }

      console.log("✅ Marketing system initialized successfully")
      console.log(
        "✅ Message timing: Welcome → Stats after 2s → Promo after 5s → Stats every 15min → Promos every 1.5 hours",
      )
    } catch (marketingError) {
      console.error("❌ Failed to initialize marketing system:", marketingError)
      console.error("❌ Marketing error stack:", marketingError.stack)
      console.log("⚠️  Bot will continue without promotional messaging")
    }

    // Start the bot
    console.log("🤖 Starting Telegram bot...")
    await bot.launch()

    console.log("=".repeat(50))
    console.log("✅ ZuckaBot started successfully!")
    console.log(`📱 Bot username: @${bot.botInfo?.username || "unknown"}`)
    console.log(`🆔 Bot ID: ${bot.botInfo?.id || "unknown"}`)
    if (CHANNEL_ID) console.log(`📢 Channel: ${CHANNEL_ID}`)
    if (GROUP_ID) console.log(`👥 Group: ${GROUP_ID}`)
    console.log(`🌐 Webhook: http://localhost:${WEBHOOK_CONFIG.port}/webhook`)
    console.log(`🏥 Health: http://localhost:${STARTUP_CONFIG.healthCheckPort}/health`)
    console.log("")
    console.log("🎯 Bot Commands Available:")
    console.log("   /start - Welcome message")
    console.log("   /links - Official links")
    console.log("   /trigger_claim - Admin: Test claim notification")
    console.log("   /trigger_stats - Admin: Test stats notification")
    console.log("=".repeat(50))

    // Send startup notification
    if (CHANNEL_ID) {
      try {
        await bot.telegram.sendMessage(
          CHANNEL_ID,
          `🚀 *ZuckaBot Started Successfully!*\n\n⏰ **Time:** ${new Date().toLocaleString()}\n🤖 **Status:** All systems operational\n📡 **Features:** Webhook, Stats, Contract Sync, Marketing\n\n*Ready to serve the community! 🎯*`,
          { parse_mode: "Markdown" },
        )
      } catch (error) {
        console.warn("⚠️  Could not send startup notification:", error.message)
      }
    }

    logActivity("BOT_STARTED", `PID: ${process.pid}, Uptime: ${process.uptime()}s`)
  } catch (error) {
    console.error("❌ Failed to start bot:", error.message)
    console.error("❌ Error stack:", error.stack)

    console.log("\n🔧 Troubleshooting suggestions:")
    console.log("1. Check if TELEGRAM_BOT_TOKEN is set correctly")
    console.log("2. Verify bot token with: npm run bot:test")
    console.log("3. Check if ports 3001 and 3002 are available")
    console.log("4. Ensure all environment variables are set")
    console.log("5. Check network connectivity")

    process.exit(1)
  }
}

// Handle process signals
process.once("SIGINT", () => gracefulShutdown("SIGINT"))
process.once("SIGTERM", () => gracefulShutdown("SIGTERM"))
process.once("SIGUSR2", () => gracefulShutdown("SIGUSR2")) // nodemon restart

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("❌ Uncaught Exception:", error)
  gracefulShutdown("UNCAUGHT_EXCEPTION")
})

process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Rejection at:", promise, "reason:", reason)
  gracefulShutdown("UNHANDLED_REJECTION")
})

// Start the bot
if (import.meta.url === `file://${process.argv[1]}`) {
  startBot()
}

export { startBot, gracefulShutdown }
