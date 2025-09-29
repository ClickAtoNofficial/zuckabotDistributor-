# 📱 ZuckaBot Mobile Setup Guide

## Quick Start (3 Steps)

### Step 1: Check Your Environment Variables
You already have these configured in your Vercel project:
- ✅ `TELEGRAM_BOT_TOKEN` - Your bot token
- ✅ `ADMIN_IDS` - Admin user IDs  
- ✅ `CHANNEL_ID` - Channel for notifications
- ✅ `GROUP_ID` - Group for management

### Step 2: Auto-Setup Missing Variables
Run this command to automatically configure the remaining variables:
\`\`\`bash
npm run setup:mobile
\`\`\`

This will set up:
- `WEBHOOK_PORT=3001` - For receiving claim notifications
- `WEBHOOK_SECRET=auto-generated` - Security for webhooks  
- `HEALTH_CHECK_PORT=3002` - For monitoring bot health

### Step 3: Start the Bot
\`\`\`bash
npm run start:mobile
\`\`\`

## 🎉 That's It!

Your bot is now running with:
- ✅ Real-time claim notifications to your channel
- ✅ Automatic stats updates every 5 minutes
- ✅ Webhook integration for dApp claims
- ✅ Health monitoring at http://localhost:3002/health

## 📊 Bot Features

### Automatic Functions:
- **Token Claims**: 1,500 ZUCKA per verified claim
- **Social Verification**: Twitter/Telegram verification required
- **Stats Updates**: Live community stats in channel
- **Anti-Spam**: Automatic moderation and rate limiting

### Admin Commands:
- `/updatestats` - Manually update channel stats
- `/updatechannel` - Force channel stats refresh
- `/moderation` - Configure moderation settings
- `/analytics` - View detailed analytics

## 🔧 Troubleshooting

**Bot not responding?**
\`\`\`bash
npm run bot:health
\`\`\`

**Check logs:**
\`\`\`bash
npm run bot:logs
\`\`\`

**Restart bot:**
\`\`\`bash
npm run bot:restart
\`\`\`

## 📱 Mobile-Friendly Features

- No complex terminal commands needed
- Auto-configuration of technical settings
- Simple start/stop commands
- Built-in health monitoring
- Real-time status updates

Your ZuckaBot is ready to manage your community! 🚀
