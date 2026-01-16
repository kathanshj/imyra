#!/bin/bash

# iMessage Bot Bridge Startup Script

echo "=========================================="
echo "iMessage Bot Bridge - Starting..."
echo "=========================================="

# Check if Bun is installed
if ! command -v bun &> /dev/null; then
    echo "❌ Bun is not installed. Installing..."
    curl -fsSL https://bun.sh/install | bash
    export BUN_INSTALL="$HOME/.bun"
    export PATH="$BUN_INSTALL/bin:$PATH"
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ Created .env file. Please edit it with your configuration."
        echo ""
        echo "Required configuration:"
        echo "  - BOT_WS_URL: Your bot WebSocket URL"
        echo "  - BOT_HEADERS_JSON: JSON string with auth token and headers"
        echo ""
        echo "Edit .env and run this script again."
        exit 1
    else
        echo "❌ .env.example not found. Please create .env manually."
        exit 1
    fi
fi

# Check required variables exist in .env file (Bun auto-loads .env)
if ! grep -q "^BOT_WS_URL=" .env 2>/dev/null; then
    echo "❌ BOT_WS_URL is not set in .env"
    exit 1
fi

if ! grep -q "^BOT_HEADERS_JSON=" .env 2>/dev/null; then
    echo "❌ BOT_HEADERS_JSON is not set in .env"
    exit 1
fi

echo "✅ Configuration loaded"
echo ""
echo "📱 iMessage Account: Messages will be sent from your default iMessage account"
echo "   Make sure kathanshjain28@gmail.com is set as your iMessage account in Messages.app"
echo ""
echo "Starting bridge service..."
echo "Press Ctrl+C to stop"
echo ""

# Run the bridge (Bun automatically loads .env file)
bun run src/index.ts
