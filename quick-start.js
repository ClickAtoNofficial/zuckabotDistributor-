const { spawn } = require("child_process")

console.log("🚀 ZuckaBot Quick Start")
console.log("======================")

// Check if this is first run
const isFirstRun = !process.env.WEBHOOK_SECRET

if (isFirstRun) {
  console.log("📱 First time setup detected...")
  console.log("🔧 Auto-configuring environment...")

  // Run mobile setup first
  const setupProcess = spawn("node", ["mobile-setup.js"], { stdio: "inherit" })

  setupProcess.on("close", (code) => {
    if (code === 0) {
      console.log("✅ Setup complete! Starting bot...")
      startBot()
    } else {
      console.error("❌ Setup failed")
      process.exit(1)
    }
  })
} else {
  console.log("✅ Environment already configured")
  startBot()
}

function startBot() {
  console.log("🤖 Starting ZuckaBot...")

  const botProcess = spawn("node", ["index.js"], {
    stdio: "inherit",
    env: {
      ...process.env,
      WEBHOOK_PORT: process.env.WEBHOOK_PORT || "3001",
      WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || "mobile_secret_" + Date.now(),
      HEALTH_CHECK_PORT: process.env.HEALTH_CHECK_PORT || "3002",
    },
  })

  botProcess.on("close", (code) => {
    console.log(`\n🛑 Bot stopped (exit code: ${code})`)
  })

  // Graceful shutdown
  process.on("SIGINT", () => {
    console.log("\n👋 Shutting down...")
    botProcess.kill("SIGINT")
  })
}
