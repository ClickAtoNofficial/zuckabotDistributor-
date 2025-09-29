const { spawn } = require("child_process")
const path = require("path")

// Import mobile setup
require("./mobile-setup")

console.log("🚀 Starting ZuckaBot for Mobile...")

// Start the main bot process
const botProcess = spawn("node", ["index.js"], {
  stdio: "inherit",
  env: {
    ...process.env,
    WEBHOOK_PORT: process.env.WEBHOOK_PORT || "3001",
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || "zuckabot_mobile_secret",
    HEALTH_CHECK_PORT: process.env.HEALTH_CHECK_PORT || "3002",
    NODE_ENV: "production",
  },
})

// Handle process events
botProcess.on("close", (code) => {
  console.log(`Bot process exited with code ${code}`)
})

botProcess.on("error", (error) => {
  console.error("Failed to start bot:", error)
})

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down bot...")
  botProcess.kill("SIGINT")
  process.exit(0)
})

console.log("✅ Bot started successfully!")
console.log("📱 Mobile-friendly setup complete")
console.log("🔗 Webhook endpoint: http://localhost:3001/webhook")
console.log("❤️ Health check: http://localhost:3002/health")
