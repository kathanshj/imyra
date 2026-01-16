#!/bin/bash

# Clean restart script for iMessage Bot Bridge

echo "Stopping any running bridge processes..."
pkill -f "bun run src/index.ts" 2>/dev/null
sleep 1

echo "Killing any process on port 3000 or 3001..."
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:3001 | xargs kill -9 2>/dev/null
sleep 1

echo ""
echo "Starting bridge with debug logging..."
echo ""

export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"

cd /Users/int1939/Downloads/myra_hq/imessage-kit-main/backend

LOG_LEVEL=debug bun run src/index.ts
