# Quick Start Guide

## Prerequisites

1. **macOS** (required for iMessage)
2. **Full Disk Access** granted to your terminal/IDE
3. **Bun** runtime (will be installed automatically)

## Installation Steps

### 1. Install Bun (if not already installed)

```bash
curl -fsSL https://bun.sh/install | bash
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
```

Add to your `~/.zshrc` or `~/.bashrc`:
```bash
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
```

### 2. Install Dependencies

```bash
# Main project dependencies
cd /Users/int1939/Downloads/myra_hq/imessage-kit-main
bun install

# Backend dependencies
cd backend
bun install
```

### 3. Configure Environment

Edit `backend/.env` and update:
- `BOT_WS_URL`: Your bot WebSocket URL
- `BOT_HEADERS_JSON`: JSON string with your `auth` token

**Important**: Update the `auth` token in `BOT_HEADERS_JSON` with your actual token.

### 4. Grant Full Disk Access

1. Open **System Settings** → **Privacy & Security** → **Full Disk Access**
2. Click **"+"** and add:
   - Your terminal (Terminal.app)
   - Your IDE (Cursor, VS Code, etc.)

### 5. Configure Hosts File (if needed)

```bash
sudo vim /etc/hosts
```

Add:
```
172.16.104.144 apolloalpha.makemytrip.com
172.16.102.178 myra-qa.makemytrip.com
127.0.0.1 apolloalpha-dev.local
```

## Running the Project

### Option 1: Using the Startup Script

```bash
cd backend
./start.sh
```

### Option 2: Direct Command

```bash
cd backend
bun run start
```

### Option 3: Development Mode (with watch)

```bash
cd backend
bun run dev
```

## Verification

1. **Check Health Endpoint** (if server is enabled):
   ```bash
   curl http://localhost:3000/health
   ```

2. **Send a test message** in Messages.app to any contact
3. **Check logs** to see:
   - iMessage → Bot: Message forwarded
   - Bot → iMessage: Bot reply received

## Troubleshooting

### "Full Disk Access" errors
- Grant Full Disk Access in System Settings
- Restart terminal/IDE after granting access

### WebSocket connection fails
- Verify `BOT_WS_URL` is correct
- Check `/etc/hosts` entries if using internal DNS
- Verify `auth` token in `BOT_HEADERS_JSON` is valid

### Messages not sending
- Ensure Messages.app is running
- Check logs for errors
- Verify WebSocket connection status

## Project Structure

```
imessage-kit-main/
├── src/              # iMessage SDK source
├── backend/          # Bot bridge backend
│   ├── src/          # Backend source code
│   ├── .env          # Configuration (create from .env.example)
│   └── start.sh      # Startup script
└── examples/         # Example scripts
```

## Next Steps

- Review `backend/README.md` for detailed documentation
- Check `backend/API_INTEGRATION.md` for API details
- Customize message handling in `backend/src/bridge-service.ts`
