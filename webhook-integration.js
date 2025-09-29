import { bot, logActivity, CHANNEL_ID } from "./bot.js"
import { getLiveContractStats, updateChannelStats } from "./bot-stats-updater.js"
import express from "express"
import crypto from "crypto"

const app = express()
app.use(express.json())

// Webhook secret for security (should be set in environment)
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "zuckabot-webhook-secret"

// Verify webhook signature
function verifyWebhookSignature(payload, signature) {
  const expectedSignature = crypto.createHmac("sha256", WEBHOOK_SECRET).update(payload).digest("hex")

  return crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expectedSignature, "hex"))
}

// Webhook endpoint for claim notifications
app.post("/webhook/claim", async (req, res) => {
  try {
    const signature = req.headers["x-webhook-signature"]
    const payload = JSON.stringify(req.body)

    if (!signature || !verifyWebhookSignature(payload, signature)) {
      console.warn("[Webhook] Invalid signature for claim notification")
      return res.status(401).json({ error: "Invalid signature" })
    }

    const { walletAddress, amount, txHash, type } = req.body

    if (type === "claim_initiated") {
      await handleClaimInitiated(walletAddress, amount)
    } else if (type === "claim_finalized") {
      await handleClaimFinalized(walletAddress, amount, txHash)
    }

    res.json({ success: true })
    logActivity("WEBHOOK_CLAIM", `Type: ${type}, Wallet: ${walletAddress}`)
  } catch (error) {
    console.error("[Webhook] Claim notification error:", error)
    res.status(500).json({ error: "Internal server error" })
  }
})

// Handle claim initiated
async function handleClaimInitiated(walletAddress, amount) {
  if (!CHANNEL_ID) return

  try {
    const message = `
⏰ *Claim Initiated*

💰 **Amount:** ${amount} ZUCKA
📍 **Wallet:** \`${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}\`
⏳ **Status:** 10-minute security countdown started

*Finalization pending...*
    `

    await bot.telegram.sendMessage(CHANNEL_ID, message, {
      parse_mode: "Markdown",
    })
  } catch (error) {
    console.error("[Webhook] Failed to send claim initiated message:", error)
  }
}

// Handle claim finalized
async function handleClaimFinalized(walletAddress, amount, txHash) {
  if (!CHANNEL_ID) return

  try {
    const message = `
🎉 *Successful Claim!*

💰 **Amount:** ${amount} ZUCKA
📍 **Wallet:** \`${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}\`
🔗 **Transaction:** [View on BSCScan](https://bscscan.com/tx/${txHash})
⏰ **Time:** ${new Date().toLocaleString()}

*Another community member has claimed their tokens!*
    `

    await bot.telegram.sendMessage(CHANNEL_ID, message, {
      parse_mode: "Markdown",
      disable_web_page_preview: true,
    })

    // Update stats after successful claim
    setTimeout(async () => {
      try {
        const contractStats = await getLiveContractStats()
        if (contractStats) {
          await updateChannelStats(contractStats)
        }
      } catch (error) {
        console.error("[Webhook] Failed to update stats after claim:", error)
      }
    }, 30000) // Wait 30 seconds for blockchain confirmation
  } catch (error) {
    console.error("[Webhook] Failed to send claim finalized message:", error)
  }
}

// Health check endpoint
app.get("/webhook/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    bot: "zuckabot",
  })
})

// Start webhook server
export function startWebhookServer(port = 3001) {
  app.listen(port, () => {
    console.log(`[Webhook] Server started on port ${port}`)
    console.log(`[Webhook] Endpoints:`)
    console.log(`  POST /webhook/claim - Claim notifications`)
    console.log(`  GET /webhook/health - Health check`)
    logActivity("WEBHOOK_SERVER_STARTED", `Port: ${port}`)
  })
}

export { app }
