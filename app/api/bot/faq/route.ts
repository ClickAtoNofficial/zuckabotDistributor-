import { NextResponse } from "next/server"

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const ADMIN_IDS = process.env.ADMIN_IDS?.split(",").map((id) => Number.parseInt(id)) || []

// FAQ Database
const FAQ_DATABASE = [
  {
    id: 1,
    keywords: ["what is", "zuckabot", "about", "project"],
    question: "What is ZuckaBot?",
    answer: `🤖 **ZuckaBot** is an AI-powered cryptocurrency project inspired by Mark Zuckerberg's innovations in artificial intelligence and social technology.

🎯 **Key Features:**
• 200M ZUCKA token pre-launch giveaway
• Individual rewards of 1,500 ZUCKA ($75 value)
• Smart contract security on BSC
• AI-powered blockchain ecosystem

🌐 **Visit:** www.zuckabot.xyz`,
    category: "general",
    usage: 0,
  },
  {
    id: 2,
    keywords: ["how to claim", "claim", "tokens", "giveaway"],
    question: "How do I claim my tokens?",
    answer: `📋 **Step-by-Step Claim Guide:**

1️⃣ Visit www.zuckabot.xyz
2️⃣ Connect your MetaMask wallet
3️⃣ Complete social verification tasks:
   • Follow @ZuckaBot on Twitter
   • Join our Telegram channel
   • Share/retweet our content
4️⃣ Submit proof links
5️⃣ Wait for verification
6️⃣ Click "Initiate Claim"
7️⃣ Wait 10 minutes for security
8️⃣ Click "Finalize Claim"
9️⃣ Receive 1,500 ZUCKA tokens!

💡 **Need BNB for gas fees (~$0.25)**`,
    category: "claiming",
    usage: 0,
  },
  {
    id: 3,
    keywords: ["fees", "gas", "cost", "bnb", "price"],
    question: "What are the fees to claim?",
    answer: `💰 **Claiming Fees:**

⚡ **Gas Fee:** ~$0.25 worth of BNB
🔒 **Security Fee:** Small BNB amount for spam prevention
💎 **Reward:** 1,500 ZUCKA tokens ($75 value)

📊 **Net Profit:** ~$74.75 per claim
🚀 **ROI:** Over 29,000%!

💡 Make sure you have at least $1 worth of BNB in your wallet for smooth transactions.`,
    category: "claiming",
    usage: 0,
  },
  {
    id: 4,
    keywords: ["launch", "when", "date", "pancakeswap", "listing"],
    question: "When will the token launch?",
    answer: `🚀 **Launch Information:**

📅 **Scheduled Launch:** October 15th, 2025
💰 **Launch Price:** $0.05 per ZUCKA
🥞 **Platform:** PancakeSwap (BSC)

⚠️ **Early Launch Possible:**
If the 200M giveaway pool is exhausted before October 15th, we'll launch earlier!

🎯 **Current Status:** Giveaway active, claim now before it's gone!`,
    category: "launch",
    usage: 0,
  },
  {
    id: 5,
    keywords: ["wallet", "metamask", "trust", "connect"],
    question: "Which wallets are supported?",
    answer: `👛 **Supported Wallets:**

✅ **MetaMask** (Recommended)
✅ **Trust Wallet**
✅ **WalletConnect** compatible wallets
✅ **Binance Chain Wallet**

🌐 **Network:** Binance Smart Chain (BSC)
⚙️ **Network Settings:**
• Chain ID: 56
• RPC: https://bsc-dataseed.binance.org/
• Symbol: BNB

💡 **Best Experience:** Use wallet's built-in browser to access www.zuckabot.xyz`,
    category: "technical",
    usage: 0,
  },
  {
    id: 6,
    keywords: ["social", "tasks", "verification", "twitter", "telegram"],
    question: "What are the social media requirements?",
    answer: `📱 **Social Media Tasks:**

🐦 **Twitter:**
• Follow @ZuckaBot
• Like and retweet our pinned post
• Share to at least 5 people/groups

📱 **Telegram:**
• Join our official channel
• Join our community group
• Share invite links

📘 **Facebook:**
• Like our page
• Share our posts

📋 **Verification:**
Submit proof links in our verification form after completing all tasks.`,
    category: "verification",
    usage: 0,
  },
  {
    id: 7,
    keywords: ["contract", "address", "bsc", "verified", "audit"],
    question: "Is the contract verified and safe?",
    answer: `🔒 **Contract Security:**

✅ **Verified on BSCScan**
✅ **Open source code**
✅ **Professional audit completed**
✅ **No hidden functions**

📋 **Contract Details:**
• **Token:** 0x54bff3901d7d27ffe21b9a23bc8efb48c9847048
• **Distributor:** 0xec222Dba73C17877773E411D15904bf205FbA149
• **Treasury:** 0x42e8D84Ff8ff8e5EaE8E2648Ebfa772ee4515c91

🔍 **View on BSCScan:** All contracts are publicly verifiable`,
    category: "security",
    usage: 0,
  },
  {
    id: 8,
    keywords: ["problem", "error", "help", "support", "issue"],
    question: "I'm having problems, where can I get help?",
    answer: `🆘 **Getting Help:**

💬 **Community Support:**
• Ask in this Telegram group
• Check pinned messages
• Use /help command

🔧 **Common Issues:**
• Clear browser cache
• Try different wallet
• Ensure sufficient BNB
• Check network settings

👨‍💻 **Technical Support:**
Contact our admins in this group with:
• Screenshot of error
• Wallet address
• Description of issue

⏰ **Response Time:** Usually within 1-2 hours`,
    category: "support",
    usage: 0,
  },
]

// Keyword matching function
function findMatchingFAQ(message: string): (typeof FAQ_DATABASE)[0] | null {
  const lowerMessage = message.toLowerCase()

  for (const faq of FAQ_DATABASE) {
    const keywordMatches = faq.keywords.filter((keyword) => lowerMessage.includes(keyword.toLowerCase())).length

    // If at least 2 keywords match or message is very similar to question
    if (keywordMatches >= 2 || lowerMessage.includes(faq.question.toLowerCase())) {
      faq.usage++
      return faq
    }
  }

  return null
}

// Check if message looks like a question
function isQuestion(message: string): boolean {
  const questionWords = ["what", "how", "when", "where", "why", "which", "who", "can", "is", "are", "do", "does"]
  const lowerMessage = message.toLowerCase()

  return (
    message.includes("?") ||
    questionWords.some((word) => lowerMessage.startsWith(word + " ")) ||
    lowerMessage.includes("help") ||
    lowerMessage.includes("problem") ||
    lowerMessage.includes("issue")
  )
}

export async function POST(request: Request) {
  try {
    const { message, chatId, userId, isAdmin } = await request.json()

    if (!message || !chatId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Check if message is a question
    if (!isQuestion(message)) {
      return NextResponse.json({ handled: false })
    }

    // Find matching FAQ
    const matchingFAQ = findMatchingFAQ(message)

    if (matchingFAQ) {
      // Send FAQ response via Telegram
      if (BOT_TOKEN) {
        try {
          const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: `❓ **${matchingFAQ.question}**\n\n${matchingFAQ.answer}\n\n💡 *This was an automated response. For more help, contact our admins.*`,
              parse_mode: "Markdown",
              reply_to_message_id: userId,
            }),
          })

          const result = await response.json()

          return NextResponse.json({
            handled: true,
            faq: matchingFAQ,
            telegram_response: result,
          })
        } catch (telegramError) {
          console.error("Telegram send error:", telegramError)
          return NextResponse.json({
            handled: true,
            faq: matchingFAQ,
            error: "Failed to send response",
          })
        }
      }

      return NextResponse.json({
        handled: true,
        faq: matchingFAQ,
      })
    }

    return NextResponse.json({ handled: false })
  } catch (error: any) {
    console.error("FAQ processing error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function GET() {
  try {
    // Return FAQ statistics and popular questions
    const sortedFAQs = FAQ_DATABASE.sort((a, b) => b.usage - a.usage)
    const categories = [...new Set(FAQ_DATABASE.map((faq) => faq.category))]

    return NextResponse.json({
      total_faqs: FAQ_DATABASE.length,
      categories,
      popular_faqs: sortedFAQs.slice(0, 5),
      all_faqs: FAQ_DATABASE,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
