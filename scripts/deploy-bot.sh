#!/bin/bash

# ZuckaBot Deployment Script
# This script sets up and deploys the ZuckaBot with proper environment configuration

set -e  # Exit on any error

echo "🚀 ZuckaBot Deployment Script"
echo "=============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    print_status "Checking Node.js installation..."
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node --version)"
        exit 1
    fi
    
    print_success "Node.js $(node --version) is installed"
}

# Check if npm is installed
check_npm() {
    print_status "Checking npm installation..."
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    print_success "npm $(npm --version) is installed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    npm install
    print_success "Dependencies installed successfully"
}

# Check environment variables
check_environment() {
    print_status "Checking environment variables..."
    
    if [ -z "$TELEGRAM_BOT_TOKEN" ]; then
        print_error "TELEGRAM_BOT_TOKEN environment variable is required"
        print_status "Please set it with: export TELEGRAM_BOT_TOKEN=your_bot_token"
        exit 1
    fi
    
    print_success "TELEGRAM_BOT_TOKEN is set"
    
    # Check optional variables
    if [ -n "$ADMIN_IDS" ]; then
        print_success "ADMIN_IDS is configured"
    else
        print_warning "ADMIN_IDS is not set (optional)"
    fi
    
    if [ -n "$CHANNEL_ID" ]; then
        print_success "CHANNEL_ID is configured"
    else
        print_warning "CHANNEL_ID is not set (optional)"
    fi
    
    if [ -n "$GROUP_ID" ]; then
        print_success "GROUP_ID is configured"
    else
        print_warning "GROUP_ID is not set (optional)"
    fi
}

# Create data directory
setup_data_directory() {
    print_status "Setting up data directory..."
    mkdir -p ./data
    chmod 755 ./data
    print_success "Data directory created"
}

# Install PM2 if not present
install_pm2() {
    print_status "Checking PM2 installation..."
    if ! command -v pm2 &> /dev/null; then
        print_status "Installing PM2 globally..."
        npm install -g pm2
        print_success "PM2 installed successfully"
    else
        print_success "PM2 is already installed"
    fi
}

# Start the bot
start_bot() {
    print_status "Starting ZuckaBot..."
    
    # Stop existing instance if running
    if pm2 list | grep -q "zuckabot"; then
        print_status "Stopping existing ZuckaBot instance..."
        pm2 stop zuckabot || true
        pm2 delete zuckabot || true
    fi
    
    # Start new instance
    pm2 start start-bot.js --name zuckabot --log-date-format="YYYY-MM-DD HH:mm:ss Z"
    pm2 save
    
    print_success "ZuckaBot started successfully with PM2"
}

# Show status
show_status() {
    echo ""
    print_status "ZuckaBot Status:"
    pm2 status zuckabot
    
    echo ""
    print_status "Health Check:"
    sleep 3  # Wait for bot to fully start
    
    if curl -s http://localhost:3002/health > /dev/null; then
        print_success "Health check passed - Bot is running"
        curl -s http://localhost:3002/health | jq '.' || echo "Health endpoint responded"
    else
        print_warning "Health check failed - Bot may still be starting"
    fi
    
    echo ""
    print_status "Useful commands:"
    echo "  npm run bot:logs     - View bot logs"
    echo "  npm run bot:restart  - Restart the bot"
    echo "  npm run bot:stop     - Stop the bot"
    echo "  npm run bot:health   - Check bot health"
    echo "  npm run bot:stats    - View bot statistics"
}

# Main deployment process
main() {
    print_status "Starting ZuckaBot deployment..."
    
    check_node
    check_npm
    check_environment
    setup_data_directory
    install_dependencies
    install_pm2
    start_bot
    show_status
    
    echo ""
    print_success "🎉 ZuckaBot deployment completed successfully!"
    print_status "The bot is now running in the background with PM2"
}

# Run main function
main "$@"
