#!/bin/bash

echo "🚀 Starting ZuckaBot in Development Mode..."
echo "=========================================="

# Check if required environment variables are set
if [ -z "$TELEGRAM_BOT_TOKEN" ]; then
    echo "❌ TELEGRAM_BOT_TOKEN is required"
    echo "Please set your environment variables first:"
    echo ""
    echo "export TELEGRAM_BOT_TOKEN='your_bot_token_here'"
    echo "export CHANNEL_ID='your_channel_id'"
    echo "export GROUP_ID='your_group_id'"
    echo "export ADMIN_IDS='your_admin_id'"
    echo ""
    exit 1
fi

# Set default ports if not specified
export WEBHOOK_PORT=${WEBHOOK_PORT:-3001}
export HEALTH_CHECK_PORT=${HEALTH_CHECK_PORT:-3002}

echo "✅ Environment configured"
echo "📱 Starting bot with nodemon for auto-restart..."
echo ""

# Start the bot with nodemon for development
npx nodemon start-bot.js
