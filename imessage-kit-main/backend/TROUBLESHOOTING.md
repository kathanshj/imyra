# Troubleshooting: Messages Not Appearing

## Issue: Messages sent in Messages.app don't show in terminal

### Quick Fixes

1. **Enable Debug Logging**
   - Stop the bridge (Ctrl+C)
   - Edit `.env` and change: `LOG_LEVEL=debug`
   - Restart: `./start.sh`
   - Now you'll see more detailed logs

2. **Check Full Disk Access** (Most Common Issue)
   ```bash
   # Check if you have access
   ls ~/Library/Messages/chat.db
   ```
   - If you get "Permission denied", you need Full Disk Access
   - System Settings → Privacy & Security → Full Disk Access
   - Add your Terminal/IDE
   - **Restart your terminal/IDE** after adding

3. **Verify Messages.app is Running**
   - Open Messages.app
   - Make sure it's not frozen
   - Try sending a test message to yourself

4. **Check Database Access**
   ```bash
   # Try to read the database
   sqlite3 ~/Library/Messages/chat.db "SELECT COUNT(*) FROM message LIMIT 1;"
   ```
   - If this fails, you need Full Disk Access

### What to Look For

After restarting with debug logging, you should see:

**When bridge starts:**
```
[bridge] Starting iMessage watcher...
[bridge] ✅ iMessage watcher started (polling for new messages)
```

**When you send a message:**
```
[bridge] 📨 Received iMessage from <sender>: <message text>
[bridge] ➡️  iMessage -> Bot: <chatId>: <message text>
```

### Common Issues

#### No logs at all when sending messages
- **Cause**: Full Disk Access not granted
- **Fix**: Grant access and restart terminal

#### "Permission denied" errors
- **Cause**: Database access blocked
- **Fix**: Full Disk Access required

#### Watcher starts but no messages detected
- **Cause**: Messages might be filtered (read, own messages, etc.)
- **Fix**: Check watcher configuration in bridge-service.ts

#### Database errors
- **Cause**: Database locked or corrupted
- **Fix**: Close Messages.app, restart, try again

### Test Commands

```bash
# Test database access
ls -la ~/Library/Messages/chat.db

# Test SQLite access
sqlite3 ~/Library/Messages/chat.db ".tables"

# Check if Messages.app is using the database
lsof ~/Library/Messages/chat.db
```

### Still Not Working?

1. **Enable maximum logging**:
   ```bash
   LOG_LEVEL=debug bun run src/index.ts
   ```

2. **Check for errors**:
   - Look for any error messages in terminal
   - Check for "Permission denied"
   - Check for database errors

3. **Verify message format**:
   - Send a simple text message (no images/files)
   - Make sure it's not a reaction/tapback
   - Make sure it's from someone else (not your own message)

4. **Restart everything**:
   - Close Messages.app
   - Stop the bridge
   - Grant Full Disk Access
   - Restart terminal
   - Start Messages.app
   - Start the bridge
