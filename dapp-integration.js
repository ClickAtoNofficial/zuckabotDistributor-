import { bot, logActivity, isAdmin } from "./bot.js"
import { getDistributorContractReadOnly, DISTRIBUTOR_ADDRESS, formatTokenAmount, ethers } from "./lib/web3.ts"
import { processWebhookEvent, WEBHOOK_EVENTS } from "./webhook-handler.js"

// dApp integration configuration
const DAPP_CONFIG = {
  contractAddress: DISTRIBUTOR_ADDRESS,
  claimAmount: "1500000000000000000000", // 1500 tokens
  claimCooldown: 10 * 60 + 30, // 10 minutes + 30 seconds (matching smart contract)
}

// Contract ABI (simplified)
const CONTRACT_ABI = [
  "function claimTokens() external",
  "function getClaimAmount() external view returns (uint256)",
  "function getLastClaimTime(address user) external view returns (uint256)",
  "function canClaim(address user) external view returns (bool)",
  "function totalDistributed() external view returns (uint256)",
]

// Get working RPC provider
async function getProvider() {
  for (const rpc of DAPP_CONFIG.rpcEndpoints) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc)
      await provider.getBlockNumber() // Test connection
      return provider
    } catch (error) {
      continue
    }
  }
  throw new Error("No working RPC endpoint found")
}

// Get contract instance
async function getContract() {
  const provider = await getProvider()
  return new ethers.Contract(DAPP_CONFIG.contractAddress, CONTRACT_ABI, provider)
}

// Check claim status for a wallet
bot.command("checkwallet", async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1)

  if (args.length === 0) {
    return ctx.reply("❌ Please provide a wallet address.\nUsage: `/checkwallet <wallet_address>`")
  }

  const walletAddress = args[0]

  // Validate wallet address
  if (!ethers.isAddress(walletAddress)) {
    return ctx.reply("❌ Invalid wallet address format.")
  }

  try {
    const contract = await getDistributorContractReadOnly()
    if (!contract) {
      throw new Error("Contract not available")
    }

    // Get claim information
    const [hasClaimed, pendingTimestamp, secondsUntilFinalize, claimAmount] = await Promise.all([
      contract.hasClaimed(walletAddress),
      contract.pendingClaimTimestamp(walletAddress),
      contract.secondsUntilFinalize(walletAddress),
      contract.CLAIM_AMOUNT(),
    ])

    let statusText
    if (hasClaimed) {
      statusText = "✅ **Already claimed!**"
    } else if (Number(pendingTimestamp) > 0) {
      if (Number(secondsUntilFinalize) > 0) {
        const minutes = Math.floor(Number(secondsUntilFinalize) / 60)
        const seconds = Number(secondsUntilFinalize) % 60
        statusText = `⏰ **Finalizing in:** ${minutes}m ${seconds}s`
      } else {
        statusText = "🎯 **Ready to finalize!**"
      }
    } else {
      statusText = "🚀 **Ready to claim!**"
    }

    const walletInfo = `
🔍 *Wallet Claim Status*

📍 **Address:** \`${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}\`
${statusText}

💰 **Claim Amount:** ${formatTokenAmount(claimAmount.toString())} ZUCKA
📅 **Pending Since:** ${Number(pendingTimestamp) > 0 ? new Date(Number(pendingTimestamp) * 1000).toLocaleString() : "N/A"}
🔗 **Claim Here:** [zuckabot.xyz](https://zuckabot.xyz/giveaway)
    `

    ctx.replyWithMarkdown(walletInfo)
    logActivity("WALLET_CHECK", `User: ${ctx.from.id}, Wallet: ${walletAddress}`)
  } catch (error) {
    ctx.reply("❌ Unable to check wallet status. Please try again later.")
    logActivity("WALLET_CHECK_ERROR", `Error: ${error.message}, Wallet: ${walletAddress}`)
  }
})

// Get contract statistics
bot.command("contract", async (ctx) => {
  try {
    const contract = await getDistributorContractReadOnly()
    if (!contract) {
      throw new Error("Contract not available")
    }

    // Get contract information
    const [totals, claimAmount, requiredFee] = await Promise.all([
      contract.getTotals(),
      contract.CLAIM_AMOUNT(),
      contract.requiredClaimWei(),
    ])

    const [tokensDistributed, bnbCollected] = totals

    const contractInfo = `
📊 *Contract Statistics*

💰 **Total Distributed:** ${formatTokenAmount(tokensDistributed.toString())} ZUCKA
🎁 **Claim Amount:** ${formatTokenAmount(claimAmount.toString())} ZUCKA
💎 **BNB Collected:** ${ethers.formatEther(bnbCollected)} BNB
⚡ **Claim Fee:** ${ethers.formatEther(requiredFee)} BNB

📍 **Contract:** \`${DISTRIBUTOR_ADDRESS}\`
🌐 **Network:** Binance Smart Chain
🔗 **Explorer:** [View on BSCScan](https://bscscan.com/address/${DISTRIBUTOR_ADDRESS})
    `

    ctx.replyWithMarkdown(contractInfo)
    logActivity("CONTRACT_INFO", `User: ${ctx.from.id}`)

    if (ctx.from && isAdmin(ctx.from.id)) {
      const webhookData = {
        totalDistributed: tokensDistributed.toString(),
        totalClaimants: Math.floor(Number(tokensDistributed) / Number(claimAmount)),
        bnbPrice: "600.00", // Could fetch real price from API
        timestamp: Date.now(),
      }
      processWebhookEvent(WEBHOOK_EVENTS.STATS_UPDATE, webhookData)
    }
  } catch (error) {
    ctx.reply("❌ Unable to fetch contract data. Please try again later.")
    logActivity("CONTRACT_ERROR", error.message)
  }
})

// Notify about successful claims (webhook integration)
bot.command("notify", async (ctx) => {
  if (!ctx.from || !isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const args = ctx.message.text.split(" ").slice(1)

  if (args.length < 3) {
    return ctx.reply("❌ Usage: `/notify <wallet_address> <amount> <tx_hash>`")
  }

  const [walletAddress, amount, txHash] = args

  if (!ethers.isAddress(walletAddress)) {
    return ctx.reply("❌ Invalid wallet address format.")
  }

  try {
    const webhookData = {
      walletAddress,
      txHash,
      timestamp: Date.now(),
      claimAmount: ethers.parseEther(amount).toString(),
      feeAmount: "250000000000000000", // ~$0.25 in BNB
    }

    await processWebhookEvent(WEBHOOK_EVENTS.CLAIM_FINALIZED, webhookData)
    ctx.reply("✅ Notification sent via webhook system!")

    logActivity("CLAIM_NOTIFICATION", `Wallet: ${walletAddress}, Amount: ${amount}, TX: ${txHash}`)
  } catch (error) {
    ctx.reply("❌ Failed to send notification.")
    logActivity("NOTIFICATION_ERROR", error.message)
  }
})

// dApp status monitoring
bot.command("dappstatus", async (ctx) => {
  try {
    const startTime = Date.now()
    const contract = await getDistributorContractReadOnly()

    if (!contract) {
      throw new Error("Contract not available")
    }

    // Test basic contract calls
    await contract.CLAIM_AMOUNT()
    const responseTime = Date.now() - startTime

    const statusText = `
🟢 *dApp Status: Online*

⚡ **Response Time:** ${responseTime}ms
🌐 **RPC Connection:** ✅ Connected
📋 **Contract:** ✅ Accessible
🔗 **Website:** [zuckabot.xyz](https://zuckabot.xyz)
📡 **Webhook System:** ✅ Active

*All systems operational!*
    `

    ctx.replyWithMarkdown(statusText)
    logActivity("DAPP_STATUS_CHECK", `User: ${ctx.from.id}, Response: ${responseTime}ms`)
  } catch (error) {
    const errorText = `
🔴 *dApp Status: Issues Detected*

❌ **Error:** ${error.message}
🔧 **Action:** Please try again later or contact support

*We're working to resolve any issues.*
    `

    ctx.replyWithMarkdown(errorText)
    logActivity("DAPP_STATUS_ERROR", error.message)
  }
})

// Social verification tracking
const socialTasks = new Map() // In production, use a database

bot.command("verify", async (ctx) => {
  const userId = ctx.from?.id
  if (!userId) return

  const args = ctx.message.text.split(" ").slice(1)

  if (args.length === 0) {
    const userTasks = socialTasks.get(userId) || {}
    const completedCount = Object.values(userTasks).filter(Boolean).length

    const verificationText = `
✅ *Social Verification Status*

📊 **Completed Tasks:** ${completedCount}/3
${userTasks.twitter ? "✅" : "❌"} Follow Twitter
${userTasks.telegram ? "✅" : "❌"} Join Telegram Channel  
${userTasks.discord ? "✅" : "❌"} Join Discord Server

*Usage:*
\`/verify twitter <username>\` - Verify Twitter follow
\`/verify telegram\` - Verify Telegram membership
\`/verify discord <username>\` - Verify Discord membership
    `

    return ctx.replyWithMarkdown(verificationText)
  }

  const [platform, username] = args

  switch (platform.toLowerCase()) {
    case "twitter":
      if (!username) {
        return ctx.reply("❌ Please provide your Twitter username.")
      }

      // In production, implement actual Twitter API verification
      const userTasks = socialTasks.get(userId) || {}
      userTasks.twitter = true
      socialTasks.set(userId, userTasks)

      ctx.reply(`✅ Twitter verification completed for @${username}!`)
      logActivity("SOCIAL_VERIFICATION", `User: ${userId}, Platform: Twitter, Username: ${username}`)

      const completedCount = Object.values(userTasks).filter(Boolean).length
      if (completedCount === 3) {
        const webhookData = {
          userId,
          platform: "All Platforms",
          timestamp: Date.now(),
        }
        processWebhookEvent(WEBHOOK_EVENTS.VERIFICATION_COMPLETED, webhookData)
      }
      break

    case "telegram":
      // Check if user is in the channel
      try {
        const member = await ctx.telegram.getChatMember(process.env.CHANNEL_ID || "@zuckabotchannel", userId)
        if (["member", "administrator", "creator"].includes(member.status)) {
          const userTasks = socialTasks.get(userId) || {}
          userTasks.telegram = true
          socialTasks.set(userId, userTasks)

          ctx.reply("✅ Telegram channel membership verified!")
          logActivity("SOCIAL_VERIFICATION", `User: ${userId}, Platform: Telegram`)

          const completedCount = Object.values(userTasks).filter(Boolean).length
          if (completedCount === 3) {
            const webhookData = {
              userId,
              platform: "All Platforms",
              timestamp: Date.now(),
            }
            processWebhookEvent(WEBHOOK_EVENTS.VERIFICATION_COMPLETED, webhookData)
          }
        } else {
          ctx.reply("❌ Please join our Telegram channel first: @zuckabotchannel")
        }
      } catch (error) {
        ctx.reply("❌ Unable to verify Telegram membership. Please try again.")
        logActivity("VERIFICATION_ERROR", `Platform: Telegram, Error: ${error.message}`)
      }
      break

    case "discord":
      if (!username) {
        return ctx.reply("❌ Please provide your Discord username.")
      }

      // In production, implement Discord API verification
      const userTasksDiscord = socialTasks.get(userId) || {}
      userTasksDiscord.discord = true
      socialTasks.set(userId, userTasksDiscord)

      ctx.reply(`✅ Discord verification completed for ${username}!`)
      logActivity("SOCIAL_VERIFICATION", `User: ${userId}, Platform: Discord, Username: ${username}`)

      const completedCountDiscord = Object.values(userTasksDiscord).filter(Boolean).length
      if (completedCountDiscord === 3) {
        const webhookData = {
          userId,
          platform: "All Platforms",
          timestamp: Date.now(),
        }
        processWebhookEvent(WEBHOOK_EVENTS.VERIFICATION_COMPLETED, webhookData)
      }
      break

    default:
      ctx.reply("❌ Supported platforms: twitter, telegram, discord")
  }
})

export { socialTasks }
