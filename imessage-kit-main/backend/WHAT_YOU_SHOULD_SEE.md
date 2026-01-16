# What You Should See in Terminal

## ✅ Yes, Messages Should Appear in Terminal!

When someone sends you a message in Messages.app, you should see logs in your terminal.

## Expected Terminal Output

### When Bridge Starts:
```
==========================================
iMessage Bot Bridge - Starting...
==========================================
✅ Configuration loaded

📱 iMessage Account: Messages will be sent from your default iMessage account
   Make sure kathanshjain28@gmail.com is set as your iMessage account in Messages.app

Starting bridge service...
Press Ctrl+C to stop

[bridge] Starting bridge service...
[bridge] Starting iMessage watcher...
[bridge] ✅ iMessage watcher started (polling for new messages)
[bridge] Bridge service started
[bridge] WebSocket state: connecting
[bridge] WebSocket state: connected
[ws] Connected to bot
[main] Bridge is running. Press Ctrl+C to stop.
```

### When Someone Sends You a Message:

**You should see:**
```
[bridge] 📨 Received iMessage from +1234567890: Hello, how are you?
[bridge] ➡️  iMessage -> Bot: iMessage;-;+1234567890: Hello, how are you?
```

**Then when bot responds:**
```
[bridge] Bot -> iMessage (from: kathanshjain28@gmail.com): iMessage;-;+1234567890: I'm doing well, thank you!
```

## Important Notes

### ✅ What WILL Show in Terminal:
- Messages sent TO you (from others)
- Messages forwarded to the bot
- Bot responses being sent back
- WebSocket connection status
- Any errors

### ❌ What WON'T Show:
- Messages you send yourself (excluded by default)
- Old messages (only new messages after bridge starts)
- Reactions/tapbacks (filtered out)

## Testing

1. **Have someone send you a message** in Messages.app
   - Or send a message to yourself from another device
   - Or use another iMessage account

2. **Watch your terminal** - you should see the logs within 2-3 seconds

3. **Wait for bot response** - should appear in both terminal and Messages.app

## If You Don't See Messages

1. **Check Full Disk Access** (most common issue):
   ```bash
   ./check-access.sh
   ```
   - If it says "Database is NOT readable", grant Full Disk Access
   - Restart terminal after granting

2. **Enable Debug Logging**:
   - Stop bridge (Ctrl+C)
   - Edit `.env`: `LOG_LEVEL=debug`
   - Restart: `./start.sh`

3. **Verify Messages.app is Running**:
   - Make sure Messages.app is open
   - Try sending a test message

4. **Check Message Source**:
   - Make sure the message is FROM someone else (not your own)
   - Make sure it's a new message (not an old one)
   - Make sure it's not a reaction/tapback

## Example Full Flow

**Terminal Output:**
```
[bridge] 📨 Received iMessage from +1234567890: I want to go to Goa
[bridge] ➡️  iMessage -> Bot: iMessage;-;+1234567890: I want to go to Goa
[bridge] Bot -> iMessage (from: kathanshjain28@gmail.com): iMessage;-;+1234567890: Great! I can help you plan your trip to Goa. When would you like to travel?
```

**In Messages.app:**
- You receive: "I want to go to Goa" (from the other person)
- You receive: "Great! I can help you plan your trip to Goa..." (from kathanshjain28@gmail.com - the bot)

## Summary

✅ **YES** - Messages sent to you should appear in terminal  
✅ **YES** - Bot responses should appear in terminal  
✅ **YES** - All activity is logged in terminal  

If you're not seeing messages, run `./check-access.sh` to diagnose!
