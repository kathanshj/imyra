# Debugging: Bot Not Responding

## Current Status

✅ Messages are being detected from iMessage  
✅ Messages are being sent to bot  
❌ Bot responses are not appearing  

## What to Check

### 1. Enable Debug Logging

Stop the bridge (Ctrl+C) and restart with debug:

```bash
LOG_LEVEL=debug bun run src/index.ts
```

### 2. Watch for These Logs

**When you send a message, you should see:**
```
[bridge] 📨 Received iMessage from <sender>: <message>
[bridge] ➡️  iMessage -> Bot: <chatId>: <message>
[ws] 📤 Sending to bot: NEW_CHAT (tempId: <tempId>)
```

**When bot responds, you should see:**
```
[ws] 📥 Received WebSocket message
[bridge] 🔵 Received bot response: NEW_CHAT_CREATED
[bridge] ✅ NEW_CHAT_CREATED received
```

**Then for the actual reply:**
```
[ws] 📥 Received WebSocket message
[bridge] 🔵 Received bot response: NEW_MESSAGE
[bridge] 📩 NEW_MESSAGE received
[bridge] Is bot reply? true/false
```

### 3. Common Issues

#### No WebSocket messages received
- **Check**: Do you see `[ws] 📥 Received WebSocket message`?
- **If NO**: Bot WebSocket might not be responding
- **Check**: WebSocket URL and auth token in `.env`

#### Bot response received but skipped
- **Check**: Look for `[bridge] Is bot reply? false`
- **Cause**: Response might be ACK instead of ASSISTANT_REPLY
- **Fix**: Check if `data.eventType === 'ASSISTANT_REPLY'`

#### ChatId not resolved
- **Check**: Look for `[bridge] Resolved chatId: NOT FOUND`
- **Cause**: tempId or conversationId mapping not working
- **Fix**: Check if tempId in response matches what we sent

#### Text not extracted
- **Check**: Look for `[bridge] Extracted text: NOT FOUND`
- **Cause**: Bot response format might be different
- **Fix**: Check `data.message.content[]` structure

### 4. Check WebSocket Connection

```bash
curl http://localhost:3000/health
```

Look for:
- `"wsConnected": true`
- `"wsState": "connected"`

### 5. Test Bot WebSocket Directly

You can test if the bot WebSocket is working using Postman or a WebSocket client:
- URL: `wss://apolloalpha.makemytrip.com/travelplex/ws/websocket`
- Send a test NEW_CHAT message
- See if you get a response

### 6. Check Full Payload

With debug logging enabled, you'll see the full bot response payload. Look for:
- `eventType`: Should be "NEW_MESSAGE" or "NEW_CHAT_CREATED"
- `data.eventType`: Should be "ASSISTANT_REPLY" for bot replies
- `data.message.content[]`: Should contain the text
- `uiMetadata.tempId`: Should match what we sent

## Next Steps

1. **Restart with debug logging**:
   ```bash
   LOG_LEVEL=debug bun run src/index.ts
   ```

2. **Send a test message**

3. **Watch the logs** - you'll see exactly where it's failing

4. **Share the logs** if you need help debugging further
