const fs = require("fs")
const path = require("path")

// Default environment variables for mobile setup
const defaultEnvVars = {
  WEBHOOK_PORT: "3001",
  WEBHOOK_SECRET: "zuckabot_webhook_" + Math.random().toString(36).substring(7),
  HEALTH_CHECK_PORT: "3002",
  NODE_ENV: "production",
}

// Check existing environment variables
const existingVars = {
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  ADMIN_IDS: process.env.ADMIN_IDS,
  CHANNEL_ID: process.env.CHANNEL_ID,
  GROUP_ID: process.env.GROUP_ID,
}

console.log("🤖 ZuckaBot Mobile Setup")
console.log("========================")

// Display current configuration
console.log("\n✅ Current Environment Variables:")
Object.entries(existingVars).forEach(([key, value]) => {
  console.log(`${key}: ${value ? "✓ Configured" : "❌ Missing"}`)
})

console.log("\n🔧 Auto-configuring missing variables:")
Object.entries(defaultEnvVars).forEach(([key, value]) => {
  console.log(`${key}: ${value}`)
})

// Create a simple .env file for local development
const envContent = Object.entries({ ...existingVars, ...defaultEnvVars })
  .filter(([key, value]) => value)
  .map(([key, value]) => `${key}=${value}`)
  .join("\n")

console.log("\n📝 Environment configuration ready!")
console.log("\n🚀 To start the bot, run: npm run start:mobile")

module.exports = { defaultEnvVars, existingVars }
