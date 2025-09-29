import { bot, settings, saveSettings, isAdmin, logActivity, CHANNEL_ID, GROUP_ID } from "./bot.js"

// Admin-only announce command
bot.command("announce", async (ctx) => {
  if (!isAdmin(ctx.from.id)) {
    await ctx.reply("❌ Admin access required.")
    return
  }

  const announcement = ctx.message.text.split(" ").slice(1).join(" ")

  if (!announcement) {
    await ctx.reply("Usage: /announce <message>")
    return
  }

  const formattedAnnouncement = `
📢 *Official Announcement*

${announcement}

🌐 www.zuckabot.xyz
  `

  try {
    if (CHANNEL_ID) {
      await ctx.telegram.sendPhoto(
        CHANNEL_ID,
        { source: "./assets/zucka-promo.jpg" },
        {
          caption: formattedAnnouncement,
          parse_mode: "Markdown",
        },
      )
    }

    await ctx.reply("✅ Announcement sent to channel!")
    logActivity("ANNOUNCEMENT", `Admin: ${ctx.from.id}`)
  } catch (error) {
    await ctx.reply("❌ Failed to send announcement.")
    logActivity("ANNOUNCEMENT_FAILED", error.message)
  }
})

// Set welcome message
bot.command("setwelcome", async (ctx) => {
  if (!isAdmin(ctx.from.id)) {
    await ctx.reply("❌ Admin access required.")
    return
  }

  const newWelcome = ctx.message.text.split(" ").slice(1).join(" ")

  if (!newWelcome) {
    await ctx.reply(`Current welcome message:\n\n${settings.welcomeMessage}`)
    return
  }

  settings.welcomeMessage = newWelcome
  await saveSettings()

  await ctx.reply("✅ Welcome message updated!")
  logActivity("WELCOME_UPDATED", `Admin: ${ctx.from.id}`)
})

// Toggle moderation
bot.command("moderation", async (ctx) => {
  if (!isAdmin(ctx.from.id)) {
    await ctx.reply("❌ Admin access required.")
    return
  }

  settings.autoModeration.enabled = !settings.autoModeration.enabled
  await saveSettings()

  const status = settings.autoModeration.enabled ? "enabled" : "disabled"
  await ctx.reply(`✅ Auto-moderation ${status}!`)
  logActivity("MODERATION_TOGGLE", `${status} by ${ctx.from.id}`)
})

// Broadcast to all groups
bot.command("broadcast", async (ctx) => {
  if (!isAdmin(ctx.from.id)) {
    await ctx.reply("❌ Admin access required.")
    return
  }

  const message = ctx.message.text.split(" ").slice(1).join(" ")

  if (!message) {
    await ctx.reply("Usage: /broadcast <message>")
    return
  }

  const broadcastMessage = `
📢 *ZuckaBot Update*

${message}

🌐 www.zuckabot.xyz
  `

  try {
    const chats = [CHANNEL_ID, GROUP_ID].filter(Boolean)

    for (const chatId of chats) {
      await ctx.telegram.sendPhoto(
        chatId,
        { source: "./assets/zucka-promo.jpg" },
        {
          caption: broadcastMessage,
          parse_mode: "Markdown",
        },
      )
    }

    await ctx.reply(`✅ Broadcast sent to ${chats.length} chats!`)
    logActivity("BROADCAST", `Admin: ${ctx.from.id}, Chats: ${chats.length}`)
  } catch (error) {
    await ctx.reply("❌ Broadcast failed.")
    logActivity("BROADCAST_FAILED", error.message)
  }
})

export { bot }
