import { bot, settings, stats, saveStats, logActivity, isAdmin, saveSettings } from "./bot.js"

// Welcome new members
bot.on("new_chat_members", async (ctx) => {
  const newMembers = ctx.message.new_chat_members

  for (const member of newMembers) {
    if (member.is_bot) continue // Skip bots

    stats.totalMembers++
    stats.welcomesSent++
    await saveStats()

    const welcomeText = settings.welcomeMessage
      .replace("{name}", member.first_name || "New Member")
      .replace("{username}", member.username ? `@${member.username}` : member.first_name)

    try {
      const welcomeMsg = await ctx.replyWithMarkdown(welcomeText)
      logActivity("WELCOME_SENT", `User: ${member.id} (${member.first_name})`)

      // Delete welcome message after 2 minutes to keep chat clean
      setTimeout(() => {
        ctx.telegram.deleteMessage(ctx.chat.id, welcomeMsg.message_id).catch(() => {})
      }, 120000)
    } catch (error) {
      logActivity("WELCOME_ERROR", `Failed to send welcome: ${error.message}`)
    }
  }
})

// Track member leaving
bot.on("left_chat_member", async (ctx) => {
  const leftMember = ctx.message.left_chat_member

  if (!leftMember.is_bot) {
    stats.totalMembers = Math.max(0, stats.totalMembers - 1)
    await saveStats()
    logActivity("MEMBER_LEFT", `User: ${leftMember.id} (${leftMember.first_name})`)
  }
})

// Admin command to customize welcome message
bot.command("welcome", async (ctx) => {
  if (!ctx.from || !ctx.from.id) return

  if (!isAdmin(ctx.from.id)) {
    return ctx.reply("❌ You need admin privileges to use this command.")
  }

  const args = ctx.message.text.split(" ").slice(1)

  if (args.length === 0) {
    const currentMessage = `
👋 *Current Welcome Message:*

${settings.welcomeMessage}

*Available placeholders:*
\`{name}\` - Member's first name
\`{username}\` - Member's username

*Usage:*
\`/welcome set <message>\` - Set new welcome message
\`/welcome reset\` - Reset to default message
    `

    return ctx.replyWithMarkdown(currentMessage)
  }

  const command = args[0].toLowerCase()

  if (command === "set") {
    const newMessage = args.slice(1).join(" ")
    if (newMessage.length > 0) {
      settings.welcomeMessage = newMessage
      await saveSettings()
      ctx.reply("✅ Welcome message updated successfully!")
      logActivity("WELCOME_MESSAGE_UPDATED", `Admin: ${ctx.from.id}`)
    } else {
      ctx.reply("❌ Please provide a welcome message.")
    }
  } else if (command === "reset") {
    settings.welcomeMessage = "Welcome to Zuckabot Community! 🚀\n\nPlease read our rules and enjoy your stay!"
    await saveSettings()
    ctx.reply("✅ Welcome message reset to default.")
    logActivity("WELCOME_MESSAGE_RESET", `Admin: ${ctx.from.id}`)
  } else {
    ctx.reply("❌ Unknown welcome command. Use `/welcome` to see available options.")
  }
})
