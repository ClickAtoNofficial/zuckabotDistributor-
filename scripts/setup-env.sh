#!/bin/bash

# Environment Setup Script for ZuckaBot
# This script helps configure environment variables

echo "🔧 ZuckaBot Environment Setup"
echo "============================="

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    touch .env
fi

echo ""
echo "Please provide the following information:"
echo ""

# Get Telegram Bot Token
read -p "Enter your Telegram Bot Token (required): " BOT_TOKEN
if [ -z "$BOT_TOKEN" ]; then
    echo "❌ Bot token is required!"
    exit 1
fi

# Get Admin IDs
read -p "Enter Admin User IDs (comma-separated, optional): " ADMIN_IDS

# Get Channel ID
read -p "Enter Telegram Channel ID (optional, e.g., @yourchannel or -100123456789): " CHANNEL_ID

# Get Group ID
read -p "Enter Telegram Group ID (optional, e.g., -123456789): " GROUP_ID

# Get Webhook Port
read -p "Enter Webhook Port (optional, default: 3001): " WEBHOOK_PORT
WEBHOOK_PORT=${WEBHOOK_PORT:-3001}

# Get Health Check Port
read -p "Enter Health Check Port (optional, default: 3002): " HEALTH_PORT
HEALTH_PORT=${HEALTH_PORT:-3002}

# Write to .env file
cat > .env << EOF
# ZuckaBot Configuration
TELEGRAM_BOT_TOKEN=$BOT_TOKEN
ADMIN_IDS=$ADMIN_IDS
CHANNEL_ID=$CHANNEL_ID
GROUP_ID=$GROUP_ID
WEBHOOK_PORT=$WEBHOOK_PORT
HEALTH_CHECK_PORT=$HEALTH_PORT

# Optional: Webhook Secret (for external integrations)
WEBHOOK_SECRET=zuckabot-webhook-secret-2025
EOF

echo ""
echo "✅ Environment configuration saved to .env"
echo ""
echo "To load these variables, run:"
echo "  source .env"
echo "  export \$(cat .env | xargs)"
echo ""
echo "Or use a tool like dotenv:"
echo "  npm install -g dotenv-cli"
echo "  dotenv npm run bot"
