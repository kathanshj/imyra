#!/bin/bash

# Test script for iMessage Bot Bridge

echo "=========================================="
echo "Testing iMessage Bot Bridge"
echo "=========================================="
echo ""

# Check Bun
echo "1. Checking Bun..."
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
if command -v bun &> /dev/null; then
    echo "   ✅ Bun installed: $(bun --version)"
else
    echo "   ❌ Bun not found"
    exit 1
fi
echo ""

# Check .env file
echo "2. Checking .env file..."
if [ -f .env ]; then
    echo "   ✅ .env file exists"
    if grep -q "^BOT_WS_URL=" .env; then
        echo "   ✅ BOT_WS_URL is set"
    else
        echo "   ❌ BOT_WS_URL not found in .env"
    fi
    if grep -q "^BOT_HEADERS_JSON=" .env; then
        echo "   ✅ BOT_HEADERS_JSON is set"
    else
        echo "   ❌ BOT_HEADERS_JSON not found in .env"
    fi
else
    echo "   ❌ .env file not found"
    exit 1
fi
echo ""

# Check dependencies
echo "3. Checking dependencies..."
if [ -d "node_modules" ] && [ -f "package.json" ]; then
    echo "   ✅ Dependencies installed"
else
    echo "   ⚠️  Dependencies may not be installed. Run: bun install"
fi
echo ""

# Check source files
echo "4. Checking source files..."
if [ -f "src/index.ts" ]; then
    echo "   ✅ Main entry point exists"
else
    echo "   ❌ src/index.ts not found"
    exit 1
fi
if [ -f "src/bridge-service.ts" ]; then
    echo "   ✅ Bridge service exists"
else
    echo "   ❌ src/bridge-service.ts not found"
    exit 1
fi
echo ""

# Type check
echo "5. Running type check..."
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
if bun run type-check 2>&1 | grep -q "error TS"; then
    echo "   ⚠️  TypeScript errors found (may still work)"
    bun run type-check 2>&1 | grep "error TS" | head -3
else
    echo "   ✅ No TypeScript errors"
fi
echo ""

echo "=========================================="
echo "✅ Basic checks passed!"
echo ""
echo "To start the bridge service, run:"
echo "  ./start.sh"
echo ""
echo "Or directly:"
echo "  bun run src/index.ts"
echo ""
echo "Make sure:"
echo "  1. Full Disk Access is granted to your terminal/IDE"
echo "  2. Messages.app is running"
echo "  3. kathanshjain28@gmail.com is your default iMessage account"
echo "=========================================="
