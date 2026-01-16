# Testing the Bridge - Next Steps

## ✅ Your Bridge is Running!

You're seeing:
- ✅ Health server started on http://localhost:3000
- ✅ Bridge service started
- ✅ WebSocket connected to bot

## 🧪 Now Test the Message Flow

### Step 1: Send a Test Message

1. **Open Messages.app** on your Mac
2. **Select any contact** (or start a new conversation)
3. **Send a test message**, for example:
   - "Hello"
   - "I want to go to Goa"
   - "Show me flights"

### Step 2: Watch the Terminal Logs

You should see in your terminal:

```
[bridge] iMessage -> Bot: <chatId>: <your message text>
```

This confirms:
- ✅ iMessage was detected
- ✅ Message was forwarded to the bot

### Step 3: Wait for Bot Response

Within a few seconds, you should see:

```
[bridge] Bot -> iMessage (from: kathanshjain28@gmail.com): <chatId>: <bot reply>
```

And in Messages.app:
- ✅ You should receive a reply from the bot
- ✅ The reply will appear as sent from **kathanshjain28@gmail.com**

## 🔍 Debugging

### If you don't see "iMessage -> Bot" logs:

1. **Check Full Disk Access**:
   - System Settings → Privacy & Security → Full Disk Access
   - Make sure your Terminal/IDE is added
   - Restart terminal if you just added it

2. **Check Messages.app**:
   - Make sure Messages.app is running
   - Try sending another message

3. **Enable debug logging**:
   - Stop the bridge (Ctrl+C)
   - Edit `.env` and set: `LOG_LEVEL=debug`
   - Restart: `./start.sh`

### If you see "iMessage -> Bot" but no response:

1. **Check WebSocket connection**:
   - Look for `[ws] Connected to bot` (you have this ✅)
   - Check for any `[ws] error` messages

2. **Verify bot is responding**:
   - Check if bot WebSocket is working
   - Verify auth token in BOT_HEADERS_JSON

3. **Check logs for errors**:
   - Look for any error messages
   - Check if conversationId is being created

## 📊 Check Health Status

In another terminal, run:
```bash
curl http://localhost:3000/health
```

Should show:
```json
{
  "status": "ok",
  "running": true,
  "wsState": "connected",
  "wsConnected": true,
  ...
}
```

## 🎯 Expected Flow

1. **You send**: "Hello" in Messages.app
2. **Bridge logs**: `[bridge] iMessage -> Bot: <chatId>: Hello`
3. **Bot processes**: (you won't see this, but bot is working)
4. **Bridge logs**: `[bridge] Bot -> iMessage: <chatId>: <bot reply>`
5. **You receive**: Bot reply in Messages.app

## ✅ Success Indicators

- ✅ Messages sent in Messages.app appear in logs
- ✅ Bot responses appear in logs
- ✅ Bot responses appear in Messages.app
- ✅ All messages sent from kathanshjain28@gmail.com

## 🛑 To Stop

Press `Ctrl+C` in the terminal to stop the bridge service.
