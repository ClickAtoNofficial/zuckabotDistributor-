import { bot, logActivity, isAdmin } from "./bot.js"

// FAQ Database with smart keyword matching
const FAQ_DATABASE = [
  {
    id: 1,
    keywords: ["what is", "zuckabot", "about", "project", "what's"],
    question: "What is ZuckaBot?",
    answer: `🤖 *ZuckaBot* is an AI-powered cryptocurrency project inspired by Mark Zuckerberg's innovations.

🎯 *Key Features:*
• 200M ZUCKA token pre-launch giveaway
• Individual rewards of 1,500 ZUCKA ($75 value)
• Smart contract security on BSC
• AI-powered blockchain ecosystem

🌐 *Visit:* www.zuckabot.xyz`,
    category: "general",
    usage: 0,
  },
  {
    id: 2,
    keywords: ["how to claim", "claim", "tokens", "giveaway", "how do i"],
    question: "How do I claim my tokens?",
    answer: `📋 *Step-by-Step Claim Guide:*

1️⃣ Visit www.zuckabot.xyz
2️⃣ Connect your MetaMask wallet
3️⃣ Complete social verification tasks
4️⃣ Submit proof links
5️⃣ Wait for verification
6️⃣ Click "Initiate Claim"
7️⃣ Wait 10 minutes for security
8️⃣ Click "Finalize Claim"
9️⃣ Receive 1,500 ZUCKA tokens!

💡 *Need BNB for gas fees (~$0.25)*`,
    category: "claiming",
    usage: 0,
  },
  {
    id: 3,
    keywords: ["fees", "gas", "cost", "bnb", "price", "how much"],
    question: "What are the fees to claim?",
    answer: `💰 *Claiming Fees:*

⚡ *Gas Fee:* ~$0.25 worth of BNB
🔒 *Security Fee:* Small BNB amount
💎 *Reward:* 1,500 ZUCKA tokens ($75 value)

📊 *Net Profit:* ~$74.75 per claim
🚀 *ROI:* Over 29,000%!`,
    category: "claiming",
    usage: 0,
  },
  {
    id: 4,
    keywords: ["launch", "when", "date", "pancakeswap", "listing"],
    question: "When will the token launch?",
    answer: `🚀 *Launch Information:*

📅 *Scheduled Launch:* October 15th, 2025
💰 *Launch Price:* $0.05 per ZUCKA
🥞 *Platform:* PancakeSwap (BSC)

⚠️ *Early Launch Possible:*
If 200M giveaway pool is exhausted before October 15th!

🎯 *Current Status:* Giveaway active!`,
    category: "launch",
    usage: 0,
  },
  {
    id: 5,
    keywords: ["wallet", "metamask", "trust", "connect", "which wallet"],
    question: "Which wallets are supported?",
    answer: `👛 *Supported Wallets:*

✅ *MetaMask* (Recommended)
✅ *Trust Wallet*
✅ *WalletConnect* compatible
✅ *Binance Chain Wallet*

🌐 *Network:* Binance Smart Chain (BSC)
💡 *Best Experience:* Use wallet's built-in browser`,
    category: "technical",
    usage: 0,
  },
  {
    id: 6,
    keywords: ["social", "tasks", "verification", "twitter", "telegram", "requirements"],
    question: "What are the social media requirements?",
    answer: `📱 *Social Media Tasks:*

🐦 *Twitter:*
• Follow @ZuckaBot
• Like and retweet pinned post
• Share to 5+ people/groups

📱 *Telegram:*
• Join official channel
• Join community group

📘 *Facebook:*
• Like our page
• Share our posts

📋 Submit proof links after completing all tasks.`,
    category: "verification",
    usage: 0,
  },
  {
    id: 7,
    keywords: ["contract", "address", "bsc", "verified", "audit", "safe", "security"],
    question: "Is the contract verified and safe?",
    answer: `🔒 *Contract Security:*

✅ *Verified on BSCScan*
✅ *Open source code*
✅ *Professional audit completed*
✅ *No hidden functions*

📋 *Contract Details:*
• Token: 0x54bff...c9847048
• Distributor: 0xec222...5FbA149

🔍 *View on BSCScan* for full verification`,
    category: "security",
    usage: 0,
  },
  {
    id: 8,
    keywords: ["problem", "error", "help", "support", "issue", "stuck", "not working"],
    question: "I'm having problems, where can I get help?",
    answer: `🆘 *Getting Help:*

💬 *Community Support:*
• Ask in this group
• Check pinned messages
• Use /help command

🔧 *Common Fixes:*
• Clear browser cache
• Try different wallet
• Ensure sufficient BNB
• Check network settings

👨‍💻 *Admin Support:* Contact admins with:
• Screenshot of error
• Wallet address
• Issue description`,
    category: "support",
    usage: 0,
  },
]

// Smart keyword matching
function findMatchingFAQ(message) {
  const lowerMessage = message.toLowerCase()
  let bestMatch = null
  let bestScore = 0

  for (const faq of FAQ_DATABASE) {
    let score = 0

    // Check keyword matches
    for (const keyword of faq.keywords) {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        score += keyword.split(" ").length // Multi-word keywords get higher score
      }
    }

    // Bonus for question similarity
    if (lowerMessage.includes(faq.question.toLowerCase().substring(0, 10))) {
      score += 5
    }

    if (score > bestScore && score >= 2) {
      // Minimum score threshold
      bestScore = score
      bestMatch = faq
    }
  }

  if (bestMatch) {
    bestMatch.usage++
  }

  return bestMatch
}

// Check if message looks like a question
function isQuestion(message) {
  const questionWords = ["what", "how", "when", "where", "why", "which", "who", "can", "is", "are", "do", "does"]
  const lowerMessage = message.toLowerCase()

  return (
    message.includes("?") ||
    questionWords.some((word) => lowerMessage.startsWith(word + " ")) ||
    lowerMessage.includes("help") ||
    lowerMessage.includes("problem") ||
    lowerMessage.includes("issue") ||
    lowerMessage.includes("stuck") ||
    lowerMessage.includes("error")
  )
}

// Auto-respond to questions in groups
bot.on("text", async (ctx) => {
  try {
    // Skip if it's a command or from admin
    if (ctx.message.text.startsWith("/") || isAdmin(ctx.from?.id)) {
      return
    }

    // Only respond in groups, not private chats
    if (ctx.chat.type === "private") {
      return
    }

    const message = ctx.message.text

    // Check if it looks like a question
    if (!isQuestion(message)) {
      return
    }

    // Find matching FAQ
    const matchingFAQ = findMatchingFAQ(message)

    if (matchingFAQ) {
      const response = `❓ *${matchingFAQ.question}*

${matchingFAQ.answer}

💡 _This was an automated response. For more help, contact our admins._`

      await ctx.replyWithMarkdown(response, {
        reply_to_message_id: ctx.message.message_id,
      })

      logActivity("FAQ_AUTO_RESPONSE", `Question: ${message.substring(0, 50)}... | FAQ ID: ${matchingFAQ.id}`)
    }
  } catch (error) {
    console.error("FAQ auto-response error:", error)
  }
})

// Manual FAQ command
bot.command("faq", async (ctx) => {
  const query = ctx.message.text.split(" ").slice(1).join(" ")

  if (!query) {
    // Show FAQ categories
    const categories = [...new Set(FAQ_DATABASE.map((faq) => faq.category))]
    const categoryList = categories.map((cat) => `• ${cat.charAt(0).toUpperCase() + cat.slice(1)}`).join("\n")

    const faqMenu = `📚 *ZuckaBot FAQ*

*Available Categories:*
${categoryList}

*Usage:*
• \`/faq <question>\` - Search for specific answer
• \`/faq popular\` - Show most asked questions
• \`/faq all\` - Show all FAQs

*Examples:*
• \`/faq how to claim\`
• \`/faq wallet support\`
• \`/faq launch date\``

    await ctx.replyWithMarkdown(faqMenu)
    return
  }

  if (query.toLowerCase() === "popular") {
    const popularFAQs = FAQ_DATABASE.sort((a, b) => b.usage - a.usage)
      .slice(0, 5)
      .map((faq, index) => `${index + 1}. ${faq.question} (${faq.usage} times asked)`)
      .join("\n")

    await ctx.replyWithMarkdown(`🔥 *Most Popular Questions:*\n\n${popularFAQs}`)
    return
  }

  if (query.toLowerCase() === "all") {
    const allFAQs = FAQ_DATABASE.map((faq, index) => `${index + 1}. ${faq.question}`).join("\n")

    await ctx.replyWithMarkdown(
      `📋 *All Available FAQs:*\n\n${allFAQs}\n\nUse \`/faq <question>\` to get specific answers.`,
    )
    return
  }

  // Search for specific FAQ
  const matchingFAQ = findMatchingFAQ(query)

  if (matchingFAQ) {
    const response = `❓ *${matchingFAQ.question}*

${matchingFAQ.answer}`

    await ctx.replyWithMarkdown(response)
    logActivity("FAQ_MANUAL_SEARCH", `Query: ${query} | FAQ ID: ${matchingFAQ.id}`)
  } else {
    await ctx.reply(`❌ No FAQ found for "${query}". Try:\n• /faq popular\n• /faq all\n• Ask our admins directly`)
  }
})

// Admin command to manage FAQs
bot.command("faqstats", async (ctx) => {
  if (!isAdmin(ctx.from?.id)) {
    return ctx.reply("❌ Admin access required.")
  }

  const totalFAQs = FAQ_DATABASE.length
  const totalUsage = FAQ_DATABASE.reduce((sum, faq) => sum + faq.usage, 0)
  const categories = [...new Set(FAQ_DATABASE.map((faq) => faq.category))]

  const topFAQs = FAQ_DATABASE.sort((a, b) => b.usage - a.usage)
    .slice(0, 3)
    .map((faq, index) => `${index + 1}. ${faq.question} (${faq.usage}x)`)
    .join("\n")

  const statsText = `📊 *FAQ System Statistics*

📚 *Total FAQs:* ${totalFAQs}
🔍 *Total Searches:* ${totalUsage}
📂 *Categories:* ${categories.length}

🔥 *Top Questions:*
${topFAQs}

📂 *Categories:* ${categories.join(", ")}`

  await ctx.replyWithMarkdown(statsText)
  logActivity("FAQ_STATS_VIEWED", `Admin: ${ctx.from.id}`)
})

export { FAQ_DATABASE, findMatchingFAQ, isQuestion }
