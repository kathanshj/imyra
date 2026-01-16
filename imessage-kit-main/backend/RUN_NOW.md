# How to Run the System - Step by Step

## Quick Start

### Step 1: Open Terminal
Open your terminal (Terminal.app or in Cursor)

### Step 2: Navigate to Backend Directory
```bash
cd /Users/int1939/Downloads/myra_hq/imessage-kit-main/backend
```

### Step 3: Check Full Disk Access (IMPORTANT!)
```bash
./check-access.sh
```

**If it says "Database is NOT readable":**
1. Open **System Settings** → **Privacy & Security** → **Full Disk Access**
2. Click **"+"** button
3. Add your **Terminal** (or **Cursor** if using Cursor)
4. Make sure it's checked/enabled
5. **Close and restart your terminal** (required!)
6. Run `./check-access.sh` again to verify

### Step 4: Start the Bridge
```bash
./start.sh
```

Or directly:
```bash
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
bun run src/index.ts
```

### Step 5: Verify It's Running
You should see:
```
==========================================
iMessage Bot Bridge - Starting...
==========================================
✅ Configuration loaded
[bridge] Starting bridge service...
[bridge] Starting iMessage watcher...
[bridge] ✅ iMessage watcher started (polling for new messages)
[bridge] Bridge service started
[bridge] WebSocket state: connecting
[bridge] WebSocket state: connected
[ws] Connected to bot
[main] Bridge is running. Press Ctrl+C to stop.
```

### Step 6: Test It
1. **Send yourself a message** from another device/account
   - Or have someone send you a message
2. **Watch the terminal** - you should see:
   ```
   [bridge] 📨 Received iMessage from <sender>: <message>
   [bridge] ➡️  iMessage -> Bot: <chatId>: <message>
   ```
3. **Wait for bot response** - you should see:
   ```
   [bridge] Bot -> iMessage (from: kathanshjain28@gmail.com): <chatId>: <bot reply>
   ```

## Alternative: Run with Debug Logging

For more detailed logs:
```bash
cd /Users/int1939/Downloads/myra_hq/imessage-kit-main/backend
LOG_LEVEL=debug bun run src/index.ts
```

## Stop the Service

Press `Ctrl+C` in the terminal

## Troubleshooting

### "Database is NOT readable"
→ Grant Full Disk Access and **restart terminal**

### "Bun not found"
→ Run: `export BUN_INSTALL="$HOME/.bun" && export PATH="$BUN_INSTALL/bin:$PATH"`

### "BOT_WS_URL is not set"
→ Check that `.env` file exists and has `BOT_WS_URL=...`

### No messages appearing
→ Check Full Disk Access, restart terminal, try again

## Health Check

In another terminal, check if service is running:
```bash
curl http://localhost:3000/health
```

Should return JSON with status information.
