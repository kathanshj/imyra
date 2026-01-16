# Run Simple Bridge

## Quick Start

```bash
cd /Users/int1939/Downloads/myra_hq/imessage-kit-main/backend
bun run simple
```

Or:
```bash
bun run src/simple-bridge.ts
```

## What It Does

1. ✅ Listens for messages sent TO kathanshjain28@gmail.com
2. ✅ Sends message to bot via WebSocket (NEW_CHAT)
3. ✅ Receives bot response (NEW_MESSAGE with ASSISTANT_REPLY)
4. ✅ Extracts TEXT content from `data.message.content[]`
5. ✅ Sends extracted text back to user in iMessage

## Configuration

Set auth token in environment:
```bash
export BOT_AUTH="your_auth_token_here"
bun run simple
```

Or edit `src/simple-bridge.ts` and update the `auth` field in `BOT_HEADERS`.

## Expected Output

```
🚀 Starting Simple iMessage Bot Bridge...
📧 Listening for messages to kathanshjain28@gmail.com

✅ Connected to bot WebSocket
✅ Bridge is running. Send a message to test!

📨 Received message from +1234567890: Hello
➡️  Sent to bot: Hello...
📥 Bot response: NEW_CHAT_CREATED
💾 Stored conversationId: ...
📥 Bot response: NEW_MESSAGE
✅ Received ASSISTANT_REPLY
📝 Extracted text: Hello! I'm Myra...
✅ Sent bot response to user: iMessage;-;+1234567890
```

## Stop

Press `Ctrl+C`
