import { bot, logActivity, stats, saveStats, CHANNEL_ID, isAdmin } from "./bot.js"
import { formatTokenAmount, ethers } from "./lib/web3.ts"

// Webhook configuration
const WEBHOOK_CONFIG = {
  port: process.env.WEBHOOK_PORT || 3001,
  secret: process.env.WEBHOOK_SECRET || "zuckabot-webhook-secret-2025",
  maxRetries: 3,
  retryDelay: 5000, // 5 seconds
}

// In-memory storage for processed transactions (in production, use a database)
const processedTxs = new Set()

// Webhook event types
const WEBHOOK_EVENTS = {
  CLAIM_INITIATED: "claim_initiated",
  CLAIM_FINALIZED: "claim_finalized",
  VERIFICATION_COMPLETED: "verification_completed",
  STATS_UPDATE: "stats_update",
}

// Format wallet address for display
function formatWalletAddress(address) {
  if (!address || !ethers.isAddress(address)) return "Unknown"
  return `${address.substring(0, 6)}...${address.substring(38)}`
}

// Send notification to Telegram channel
async function sendChannelNotification(message, options = {}) {
  if (!CHANNEL_ID) {
    console.log("[v0] No channel ID configured, skipping notification")
    return false
  }

  try {
    const messageOptions = {
      parse_mode: "Markdown",
      disable_web_page_preview: true,
      ...options,
    }

    await bot.telegram.sendMessage(CHANNEL_ID, message, messageOptions)
    console.log("[v0] Channel notification sent successfully")
    return true
  } catch (error) {
    console.error("[v0] Failed to send channel notification:", error.message)
    return false
  }
}

// Handle claim initiated event
async function handleClaimInitiated(data) {
  const { walletAddress, txHash, timestamp, claimAmount } = data

  if (!walletAddress || !txHash) {
    console.error("[v0] Invalid claim initiated data:", data)
    return
  }

  // Prevent duplicate processing
  if (processedTxs.has(txHash)) {
    console.log("[v0] Transaction already processed:", txHash)
    return
  }
  processedTxs.add(txHash)

  const notificationText = `
🚀 *Claim Initiated!*

💰 **Amount:** ${formatTokenAmount(claimAmount || "1500000000000000000000")} ZUCKA
📍 **Wallet:** \`${formatWalletAddress(walletAddress)}\`
⏰ **Time:** ${new Date(timestamp || Date.now()).toLocaleString()}
🔗 **TX:** [View on BSCScan](https://bscscan.com/tx/${txHash})

*10-minute security countdown has started! ⏳*
  `

  const success = await sendChannelNotification(notificationText)

  if (success) {
    // Update stats
    stats.totalInitiations = (stats.totalInitiations || 0) + 1
    await saveStats()

    logActivity("CLAIM_INITIATED_WEBHOOK", `Wallet: ${walletAddress}, TX: ${txHash}`)
  }
}

// Handle claim finalized event
async function handleClaimFinalized(data) {
  const { walletAddress, txHash, timestamp, claimAmount, feeAmount } = data

  if (!walletAddress || !txHash) {
    console.error("[v0] Invalid claim finalized data:", data)
    return
  }

  // Prevent duplicate processing
  if (processedTxs.has(txHash)) {
    console.log("[v0] Transaction already processed:", txHash)
    return
  }
  processedTxs.add(txHash)

  const notificationText = `
🎉 *Successful Claim Alert!*

💰 **Amount:** ${formatTokenAmount(claimAmount || "1500000000000000000000")} ZUCKA
📍 **Wallet:** \`${formatWalletAddress(walletAddress)}\`
⏰ **Time:** ${new Date(timestamp || Date.now()).toLocaleString()}
💎 **Fee Paid:** ${ethers.formatEther(feeAmount || "0")} BNB
🔗 **TX:** [View on BSCScan](https://bscscan.com/tx/${txHash})

*Another community member has successfully claimed their tokens! 🚀*

🔥 **Join the giveaway:** [zuckabot.xyz](https://zuckabot.xyz/giveaway)
  `

  const success = await sendChannelNotification(notificationText)

  if (success) {
    // Update stats
    stats.totalClaims = (stats.totalClaims || 0) + 1
    stats.totalClaimedAmount =
      (stats.totalClaimedAmount || 0) + Number.parseFloat(ethers.formatEther(claimAmount || "1500000000000000000000"))
    await saveStats()

    logActivity("CLAIM_FINALIZED_WEBHOOK", `Wallet: ${walletAddress}, TX: ${txHash}`)
  }
}

// Handle verification completed event
async function handleVerificationCompleted(data) {
  const { walletAddress, userId, platform, timestamp } = data

  if (!walletAddress && !userId) {
    console.error("[v0] Invalid verification data:", data)
    return
  }

  const notificationText = `
✅ *Verification Completed!*

👤 **User:** ${userId ? `User ID: ${userId}` : `Wallet: ${formatWalletAddress(walletAddress)}`}
📱 **Platform:** ${platform || "All Platforms"}
⏰ **Time:** ${new Date(timestamp || Date.now()).toLocaleString()}

*Another user is ready to claim their 1,500 ZUCKA tokens! 🎯*

🔥 **Start verification:** [zuckabot.xyz](https://zuckabot.xyz/giveaway)
  `

  const success = await sendChannelNotification(notificationText)

  if (success) {
    // Update stats
    stats.totalVerifications = (stats.totalVerifications || 0) + 1
    await saveStats()

    logActivity("VERIFICATION_WEBHOOK", `User: ${userId || walletAddress}, Platform: ${platform}`)
  }
}

// Handle stats update event
async function handleStatsUpdate(data) {
  const { totalDistributed, totalClaimants, bnbPrice, timestamp } = data

  if (!totalDistributed) {
    console.error("[v0] Invalid stats update data:", data)
    return
  }

  const notificationText = `
📊 *Contract Stats Update*

💰 **Total Distributed:** ${formatTokenAmount(totalDistributed)} ZUCKA
👥 **Total Claimants:** ${totalClaimants || 0}
💎 **BNB Price:** $${bnbPrice || "0.00"}
⏰ **Updated:** ${new Date(timestamp || Date.now()).toLocaleString()}

*Live stats from the ZuckaDistributor contract! 📈*
  `

  const success = await sendChannelNotification(notificationText)

  if (success) {
    logActivity(
      "STATS_UPDATE_WEBHOOK",
      `Distributed: ${formatTokenAmount(totalDistributed)}, Claimants: ${totalClaimants}`,
    )
  }
}

// Process webhook event
async function processWebhookEvent(eventType, data, retryCount = 0) {
  try {
    console.log(`[v0] Processing webhook event: ${eventType}`, data)

    switch (eventType) {
      case WEBHOOK_EVENTS.CLAIM_INITIATED:
        await handleClaimInitiated(data)
        break
      case WEBHOOK_EVENTS.CLAIM_FINALIZED:
        await handleClaimFinalized(data)
        break
      case WEBHOOK_EVENTS.VERIFICATION_COMPLETED:
        await handleVerificationCompleted(data)
        break
      case WEBHOOK_EVENTS.STATS_UPDATE:
        await handleStatsUpdate(data)
        break
      default:
        console.warn("[v0] Unknown webhook event type:", eventType)
    }
  } catch (error) {
    console.error(`[v0] Error processing webhook event ${eventType}:`, error.message)

    // Retry logic
    if (retryCount < WEBHOOK_CONFIG.maxRetries) {
      console.log(`[v0] Retrying webhook event ${eventType} (attempt ${retryCount + 1}/${WEBHOOK_CONFIG.maxRetries})`)
      setTimeout(() => {
        processWebhookEvent(eventType, data, retryCount + 1)
      }, WEBHOOK_CONFIG.retryDelay)
    } else {
      console.error(`[v0] Max retries exceeded for webhook event ${eventType}`)
      logActivity("WEBHOOK_ERROR", `Event: ${eventType}, Error: ${error.message}`)
    }
  }
}

// Webhook endpoint handler (for external integrations)
function createWebhookHandler() {
  return async (req, res) => {
    try {
      // Verify webhook secret
      const providedSecret = req.headers["x-webhook-secret"] || req.body?.secret
      if (providedSecret !== WEBHOOK_CONFIG.secret) {
        console.warn("[v0] Invalid webhook secret provided")
        return res.status(401).json({ error: "Invalid webhook secret" })
      }

      const { event, data } = req.body

      if (!event || !data) {
        return res.status(400).json({ error: "Missing event or data" })
      }

      // Process the webhook event asynchronously
      processWebhookEvent(event, data)

      res.status(200).json({ success: true, message: "Webhook received" })
    } catch (error) {
      console.error("[v0] Webhook handler error:", error.message)
      res.status(500).json({ error: "Internal server error" })
    }
  }
}

// Manual webhook trigger commands for admins
bot.command("trigger_claim", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const args = ctx.message.text.split(" ").slice(1)
  if (args.length < 2) {
    return ctx.reply("❌ Usage: `/trigger_claim <wallet_address> <tx_hash> [amount]`")
  }

  const [walletAddress, txHash, amount] = args

  if (!ethers.isAddress(walletAddress)) {
    return ctx.reply("❌ Invalid wallet address format.")
  }

  const webhookData = {
    walletAddress,
    txHash,
    timestamp: Date.now(),
    claimAmount: amount || "1500000000000000000000",
    feeAmount: "250000000000000000", // ~$0.25 in BNB
  }

  await processWebhookEvent(WEBHOOK_EVENTS.CLAIM_FINALIZED, webhookData)
  ctx.reply("✅ Claim notification triggered successfully!")
})

bot.command("trigger_stats", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const webhookData = {
    totalDistributed: (stats.totalClaimedAmount || 0) * 1e18,
    totalClaimants: stats.totalClaims || 0,
    bnbPrice: "600.00",
    timestamp: Date.now(),
  }

  await processWebhookEvent(WEBHOOK_EVENTS.STATS_UPDATE, webhookData)
  ctx.reply("✅ Stats update notification triggered successfully!")
})

// Export webhook functions and configuration
export { WEBHOOK_CONFIG, WEBHOOK_EVENTS, processWebhookEvent, createWebhookHandler, sendChannelNotification }
