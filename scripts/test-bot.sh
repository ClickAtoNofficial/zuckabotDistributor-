#!/bin/bash

echo "🔍 Testing ZuckaBot Configuration..."
echo "=================================="

# Check if bot token is set
if [ -z "$TELEGRAM_BOT_TOKEN" ]; then
    echo "❌ TELEGRAM_BOT_TOKEN is not set"
    echo "Please set your Telegram bot token:"
    echo "export TELEGRAM_BOT_TOKEN='your_bot_token_here'"
    exit 1
else
    echo "✅ TELEGRAM_BOT_TOKEN is set"
fi

# Test bot token validity
echo "🔍 Testing bot token validity..."
response=$(curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getMe")
if echo "$response" | grep -q '"ok":true'; then
    username=$(echo "$response" | grep -o '"username":"[^"]*"' | cut -d'"' -f4)
    echo "✅ Bot token is valid - @$username"
else
    echo "❌ Bot token is invalid"
    echo "Response: $response"
    exit 1
fi

# Check optional environment variables
echo ""
echo "📋 Environment Variables:"
echo "CHANNEL_ID: ${CHANNEL_ID:-'Not set'}"
echo "GROUP_ID: ${GROUP_ID:-'Not set'}"
echo "ADMIN_IDS: ${ADMIN_IDS:-'Not set'}"
echo "WEBHOOK_PORT: ${WEBHOOK_PORT:-'3001 (default)'}"
echo "HEALTH_CHECK_PORT: ${HEALTH_CHECK_PORT:-'3002 (default)'}"

# Check if ports are available
echo ""
echo "🔍 Checking port availability..."
if lsof -i :3001 > /dev/null 2>&1; then
    echo "⚠️  Port 3001 is already in use"
else
    echo "✅ Port 3001 is available"
fi

if lsof -i :3002 > /dev/null 2>&1; then
    echo "⚠️  Port 3002 is already in use"
else
    echo "✅ Port 3002 is available"
fi

echo ""
echo "🚀 Configuration test complete!"
echo "You can now start the bot with: npm run bot"
