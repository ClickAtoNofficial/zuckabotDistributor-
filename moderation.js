import { bot, settings, stats, saveStats, logActivity, isAdmin, saveSettings } from "./bot.js"

// Spam detection patterns
const SPAM_PATTERNS = [
  /(.)\1{10,}/g, // Repeated characters
  /[A-Z]{20,}/g, // Excessive caps
  /(https?:\/\/[^\s]+){3,}/g, // Multiple links
  /(.{1,10})\1{5,}/g, // Repeated phrases
]

// Check if message is spam
function isSpam(text) {
  if (!text) return false

  // Check banned words
  const lowerText = text.toLowerCase()
  for (const word of settings.autoModeration.bannedWords) {
    if (lowerText.includes(word.toLowerCase())) {
      return true
    }
  }

  // Check message length
  if (text.length > settings.autoModeration.maxMessageLength) {
    return true
  }

  // Check spam patterns
  for (const pattern of SPAM_PATTERNS) {
    if (pattern.test(text)) {
      return true
    }
  }

  return false
}

// Auto-moderation middleware
bot.use(async (ctx, next) => {
  if (!settings.autoModeration.enabled) {
    return next()
  }

  const message = ctx.message
  if (!message || !message.text) {
    return next()
  }

  stats.messagesProcessed++

  // Check for spam
  if (isSpam(message.text)) {
    stats.spamBlocked++
    await saveStats()

    if (settings.autoModeration.deleteSpam) {
      try {
        await ctx.deleteMessage()
        logActivity("SPAM_DELETED", `User: ${ctx.from.id}, Message: ${message.text.substring(0, 50)}...`)

        // Warn user
        const warningMsg = await ctx.reply(
          `⚠️ @${ctx.from.username || ctx.from.first_name}, your message was removed for violating community guidelines.`,
          { reply_to_message_id: message.message_id },
        )

        // Delete warning after 10 seconds
        setTimeout(() => {
          ctx.telegram.deleteMessage(ctx.chat.id, warningMsg.message_id).catch(() => {})
        }, 10000)

        return // Don't process further
      } catch (error) {
        logActivity("MODERATION_ERROR", `Failed to delete spam: ${error.message}`)
      }
    }
  }

  return next()
})

// Admin command to update moderation settings
bot.command("moderation", async (ctx) => {
  if (!ctx.from || !ctx.from.id) return

  if (!isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const args = ctx.message.text.split(" ").slice(1)

  if (args.length === 0) {
    const status = settings.autoModeration.enabled ? "✅ Enabled" : "❌ Disabled"
    const settingsText = `
🛡️ *Auto-Moderation Settings*

Status: ${status}
Delete Spam: ${settings.autoModeration.deleteSpam ? "✅" : "❌"}
Max Message Length: ${settings.autoModeration.maxMessageLength}
Banned Words: ${settings.autoModeration.bannedWords.length}

*Usage:*
\`/moderation toggle\` - Enable/disable moderation
\`/moderation addword <word>\` - Add banned word
\`/moderation removeword <word>\` - Remove banned word
\`/moderation maxlength <number>\` - Set max message length
    `

    return ctx.replyWithMarkdown(settingsText)
  }

  const command = args[0].toLowerCase()

  switch (command) {
    case "toggle":
      settings.autoModeration.enabled = !settings.autoModeration.enabled
      await saveSettings()
      const newStatus = settings.autoModeration.enabled ? "enabled" : "disabled"
      ctx.reply(`🛡️ Auto-moderation ${newStatus}.`)
      logActivity("MODERATION_TOGGLE", `Status: ${newStatus}, Admin: ${ctx.from.id}`)
      break

    case "addword":
      if (args[1]) {
        const word = args[1].toLowerCase()
        if (!settings.autoModeration.bannedWords.includes(word)) {
          settings.autoModeration.bannedWords.push(word)
          await saveSettings()
          ctx.reply(`✅ Added "${word}" to banned words list.`)
          logActivity("BANNED_WORD_ADDED", `Word: ${word}, Admin: ${ctx.from.id}`)
        } else {
          ctx.reply(`⚠️ "${word}" is already in the banned words list.`)
        }
      } else {
        ctx.reply("❌ Please specify a word to ban.")
      }
      break

    case "removeword":
      if (args[1]) {
        const word = args[1].toLowerCase()
        const index = settings.autoModeration.bannedWords.indexOf(word)
        if (index > -1) {
          settings.autoModeration.bannedWords.splice(index, 1)
          await saveSettings()
          ctx.reply(`✅ Removed "${word}" from banned words list.`)
          logActivity("BANNED_WORD_REMOVED", `Word: ${word}, Admin: ${ctx.from.id}`)
        } else {
          ctx.reply(`⚠️ "${word}" is not in the banned words list.`)
        }
      } else {
        ctx.reply("❌ Please specify a word to remove.")
      }
      break

    case "maxlength":
      if (args[1] && !isNaN(args[1])) {
        const length = Number.parseInt(args[1])
        if (length > 0 && length <= 4096) {
          settings.autoModeration.maxMessageLength = length
          await saveSettings()
          ctx.reply(`✅ Maximum message length set to ${length} characters.`)
          logActivity("MAX_LENGTH_UPDATED", `Length: ${length}, Admin: ${ctx.from.id}`)
        } else {
          ctx.reply("❌ Please specify a valid length between 1 and 4096.")
        }
      } else {
        ctx.reply("❌ Please specify a valid number.")
      }
      break

    default:
      ctx.reply("❌ Unknown moderation command. Use `/moderation` to see available options.")
  }
})

export { isSpam }
