import { bot, stats, saveStats, logActivity, CHANNEL_ID, isAdmin } from "./bot.js"
import { ethers } from "ethers"
import { getDistributorContractReadOnly, formatTokenAmount } from "./lib/web3.ts"

// Stats update configuration
const STATS_UPDATE_INTERVAL = 5 * 60 * 1000 // 5 minutes
const CHANNEL_UPDATE_INTERVAL = 30 * 60 * 1000 // 30 minutes

let lastChannelUpdate = 0
let statsUpdateTimer = null

// Get live contract stats
async function getLiveContractStats() {
  try {
    const contract = await getDistributorContractReadOnly()
    if (!contract) {
      throw new Error("Contract not available")
    }

    const [totals, claimAmount, requiredFee] = await Promise.all([
      contract.getTotals(),
      contract.CLAIM_AMOUNT(),
      contract.requiredClaimWei(),
    ])

    const [tokensDistributed, bnbCollected] = totals

    return {
      tokensDistributed: formatTokenAmount(tokensDistributed.toString()),
      bnbCollected: ethers.formatEther(bnbCollected),
      claimAmount: formatTokenAmount(claimAmount.toString()),
      requiredFee: ethers.formatEther(requiredFee),
      totalClaims: Math.floor(Number(tokensDistributed) / Number(claimAmount)),
    }
  } catch (error) {
    console.error("[Stats] Failed to get live contract stats:", error)
    return null
  }
}

// Update stats in memory and storage
async function updateStats() {
  try {
    console.log("[Stats] Updating live statistics...")

    const contractStats = await getLiveContractStats()
    if (contractStats) {
      // Update internal stats
      stats.totalClaims = contractStats.totalClaims
      stats.totalDistributed = contractStats.tokensDistributed
      stats.totalBNBCollected = contractStats.bnbCollected
      stats.lastContractUpdate = Date.now()

      await saveStats()
      console.log("[Stats] Statistics updated successfully")

      // Update channel if enough time has passed
      const now = Date.now()
      if (CHANNEL_ID && now - lastChannelUpdate >= CHANNEL_UPDATE_INTERVAL) {
        await updateChannelStats(contractStats)
        lastChannelUpdate = now
      }
    }
  } catch (error) {
    console.error("[Stats] Failed to update statistics:", error)
    logActivity("STATS_UPDATE_ERROR", error.message)
  }
}

// Post stats update to channel
async function updateChannelStats(contractStats) {
  // DISABLED - This was causing duplicate statistics messages
  console.log("[Stats] Channel stats posting DISABLED to prevent duplicates")
  return
}

// Start stats monitoring
export function startStatsMonitoring() {
  console.log("[Stats] Stats monitoring DISABLED to prevent duplicate messages")
  // Monitoring disabled to prevent conflicts with other systems
  return
}

// Stop stats monitoring
export function stopStatsMonitoring() {
  if (statsUpdateTimer) {
    clearInterval(statsUpdateTimer)
    statsUpdateTimer = null
    console.log("[Stats] Stats monitoring stopped")
    logActivity("STATS_MONITORING_STOPPED", "Monitoring disabled")
  }
}

// Manual stats update command for admins
bot.command("updatestats", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  try {
    ctx.reply("🔄 Updating live statistics...")
    await updateStats()

    const contractStats = await getLiveContractStats()
    if (contractStats) {
      const statsText = `
✅ *Statistics Updated Successfully*

📊 **Current Stats:**
💰 Distributed: ${contractStats.tokensDistributed} ZUCKA
🎯 Total Claims: ${contractStats.totalClaims}
💎 BNB Collected: ${contractStats.bnbCollected} BNB

⏰ Last Update: ${new Date().toLocaleString()}
      `

      ctx.replyWithMarkdown(statsText)
    } else {
      ctx.reply("⚠️ Stats updated but contract data unavailable")
    }

    logActivity("MANUAL_STATS_UPDATE", `Admin: ${ctx.from.id}`)
  } catch (error) {
    ctx.reply("❌ Failed to update statistics. Please try again.")
    logActivity("MANUAL_STATS_ERROR", error.message)
  }
})

// Force channel update command for admins
bot.command("updatechannel", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  if (!CHANNEL_ID) {
    return ctx.reply("❌ No channel ID configured.")
  }

  try {
    ctx.reply("📢 Updating channel statistics...")

    const contractStats = await getLiveContractStats()
    if (contractStats) {
      await updateChannelStats(contractStats)
      lastChannelUpdate = Date.now()
      ctx.reply("✅ Channel statistics updated successfully!")
    } else {
      ctx.reply("❌ Failed to get contract statistics.")
    }

    logActivity("MANUAL_CHANNEL_UPDATE", `Admin: ${ctx.from.id}`)
  } catch (error) {
    ctx.reply("❌ Failed to update channel. Please try again.")
    logActivity("MANUAL_CHANNEL_ERROR", error.message)
  }
})

export { getLiveContractStats, updateChannelStats }
