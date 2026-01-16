#!/bin/bash

echo "=========================================="
echo "Checking iMessage Database Access"
echo "=========================================="
echo ""

# Check if database exists
echo "1. Checking database file..."
if [ -f ~/Library/Messages/chat.db ]; then
    echo "   ✅ Database file exists"
    ls -lh ~/Library/Messages/chat.db | awk '{print "   Size: " $5}'
else
    echo "   ❌ Database file not found!"
    echo "   Make sure Messages.app has been used at least once"
    exit 1
fi
echo ""

# Check read access
echo "2. Checking read access..."
if [ -r ~/Library/Messages/chat.db ]; then
    echo "   ✅ Database is readable"
else
    echo "   ❌ Database is NOT readable!"
    echo "   → You need Full Disk Access"
    echo "   → System Settings → Privacy & Security → Full Disk Access"
    echo "   → Add your Terminal/IDE and restart it"
    exit 1
fi
echo ""

# Try to query database
echo "3. Testing database query..."
if command -v sqlite3 &> /dev/null; then
    if sqlite3 ~/Library/Messages/chat.db "SELECT COUNT(*) FROM message LIMIT 1;" 2>/dev/null; then
        COUNT=$(sqlite3 ~/Library/Messages/chat.db "SELECT COUNT(*) FROM message;" 2>/dev/null)
        echo "   ✅ Database query successful"
        echo "   Total messages in database: $COUNT"
    else
        echo "   ❌ Cannot query database!"
        echo "   → Full Disk Access required"
        echo "   → Grant access and restart terminal"
        exit 1
    fi
else
    echo "   ⚠️  sqlite3 not installed (optional, but helpful for testing)"
fi
echo ""

# Check if Messages.app is using the database
echo "4. Checking if Messages.app is running..."
if pgrep -x "Messages" > /dev/null; then
    echo "   ✅ Messages.app is running"
else
    echo "   ⚠️  Messages.app is not running"
    echo "   → Start Messages.app for best results"
fi
echo ""

echo "=========================================="
echo "✅ All checks passed! Database is accessible."
echo ""
echo "If messages still don't appear:"
echo "  1. Restart the bridge service"
echo "  2. Send a NEW message in Messages.app (not an old one)"
echo "  3. Make sure the message is from someone else (not your own)"
echo "  4. Enable debug logging: LOG_LEVEL=debug"
echo "=========================================="
