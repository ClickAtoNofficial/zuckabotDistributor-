# ZuckaBot Deployment Guide

## Quick Start

### 1. Environment Setup
\`\`\`bash
# Clone or download the project
cd your-project-directory

# Set up environment variables
chmod +x scripts/setup-env.sh
./scripts/setup-env.sh

# Load environment variables
source .env
export $(cat .env | xargs)
\`\`\`

### 2. Deploy with Script
\`\`\`bash
# Make deployment script executable
chmod +x scripts/deploy-bot.sh

# Run deployment
./scripts/deploy-bot.sh
\`\`\`

### 3. Manual Deployment
\`\`\`bash
# Install dependencies
npm install

# Start the bot
npm run bot

# Or start with PM2 for production
npm run bot:pm2
\`\`\`

## Available Commands

### Development
- `npm run bot` - Start bot in foreground
- `npm run bot:dev` - Start bot with auto-restart on file changes

### Production (PM2)
- `npm run bot:pm2` - Start bot with PM2
- `npm run bot:stop` - Stop the bot
- `npm run bot:restart` - Restart the bot
- `npm run bot:logs` - View bot logs

### Monitoring
- `npm run bot:health` - Check bot health
- `npm run bot:stats` - View bot statistics

## Docker Deployment

### Using Docker Compose
\`\`\`bash
# Create .env file with your configuration
cp .env.example .env

# Start with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f zuckabot

# Stop
docker-compose down
\`\`\`

### Using Docker directly
\`\`\`bash
# Build image
docker build -t zuckabot .

# Run container
docker run -d \
  --name zuckabot \
  -p 3001:3001 \
  -p 3002:3002 \
  -e TELEGRAM_BOT_TOKEN=your_token \
  -v $(pwd)/data:/app/data \
  zuckabot
\`\`\`

## Environment Variables

### Required
- `TELEGRAM_BOT_TOKEN` - Your Telegram bot token from @BotFather

### Optional
- `ADMIN_IDS` - Comma-separated list of admin user IDs
- `CHANNEL_ID` - Telegram channel ID for notifications
- `GROUP_ID` - Telegram group ID for management
- `WEBHOOK_PORT` - Port for webhook server (default: 3001)
- `HEALTH_CHECK_PORT` - Port for health checks (default: 3002)

## Monitoring Endpoints

- `http://localhost:3002/health` - Health check endpoint
- `http://localhost:3002/stats` - Bot statistics
- `http://localhost:3001/webhook` - Webhook endpoint for external integrations

## Troubleshooting

### Bot won't start
1. Check environment variables: `npm run bot:health`
2. Verify bot token is valid
3. Check logs: `npm run bot:logs`

### Webhook issues
1. Ensure port 3001 is accessible
2. Check firewall settings
3. Verify webhook secret configuration

### Health check fails
1. Wait 30 seconds after startup
2. Check if port 3002 is accessible
3. Review application logs

## Production Considerations

1. **Process Management**: Use PM2 or Docker for automatic restarts
2. **Logging**: Configure log rotation and monitoring
3. **Security**: Use environment variables, not hardcoded tokens
4. **Monitoring**: Set up health check alerts
5. **Backup**: Regularly backup the `./data` directory
