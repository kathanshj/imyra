# Quick Test Guide

## ✅ System Status: READY

All components are installed and configured. Here's how to test:

## Step 1: Verify Prerequisites

1. **Full Disk Access** (Required)
   - System Settings → Privacy & Security → Full Disk Access
   - Add your Terminal/IDE
   - Restart terminal after adding

2. **Messages.app Running**
   - Open Messages.app
   - Make sure it's signed in with kathanshjain28@gmail.com

3. **iMessage Account**
   - Messages → Settings → iMessage
   - Verify kathanshjain28@gmail.com is active and default

## Step 2: Start the Bridge

```bash
cd /Users/int1939/Downloads/myra_hq/imessage-kit-main/backend
./start.sh
```

You should see:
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
[bridge] Bridge service started
[ws] Connected to bot
```

## Step 3: Test the Flow

1. **Send a test message** in Messages.app to any contact
2. **Watch the logs** - you should see:
   ```
   [bridge] iMessage -> Bot: <chatId>: <your message>
   ```
3. **Wait for bot response** - you should see:
   ```
   [bridge] Bot -> iMessage (from: kathanshjain28@gmail.com): <chatId>: <bot reply>
   ```

## Step 4: Verify Health Endpoint

In another terminal:
```bash
curl http://localhost:3000/health
```

Should return:
```json
{"status":"ok","running":true,"wsState":"connected",...}
```

## Troubleshooting

### "Full Disk Access" error
- Grant access in System Settings
- Restart terminal/IDE

### WebSocket connection fails
- Check BOT_WS_URL in .env
- Verify network connectivity
- Check auth token in BOT_HEADERS_JSON

### Messages not sending
- Ensure Messages.app is running
- Check iMessage is enabled
- Verify account is active

### No bot responses
- Check WebSocket connection status
- Verify bot is responding
- Check logs for errors

## Debug Mode

For detailed logging:
```bash
LOG_LEVEL=debug bun run src/index.ts
```

This will show:
- Full bot response payloads
- Message routing details
- WebSocket state changes
