# Quick Setup Guide

## Prerequisites

1. **Install Bun** (if not already installed):
   ```bash
   curl -fsSL https://bun.sh/install | bash
   ```

2. **Grant Full Disk Access**:
   - Open System Settings → Privacy & Security → Full Disk Access
   - Add your terminal/IDE (Terminal, Cursor, VS Code, etc.)

3. **Configure Hosts File** (if needed):
   ```bash
   sudo vim /etc/hosts
   ```
   Add:
   ```
   172.16.104.144 apolloalpha.makemytrip.com
   172.16.102.178 myra-qa.makemytrip.com
   127.0.0.1 apolloalpha-dev.local
   ```

## Installation

```bash
cd backend
bun install
```

## Configuration

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and update:
   - `BOT_WS_URL`: Your bot WebSocket URL
   - `BOT_HEADERS_JSON`: JSON string with your auth token and headers
   - Other settings as needed

## Running

### Start the Bridge

```bash
bun run start
```

### Development Mode (with watch)

```bash
bun run dev
```

## Testing

Once running, you can:

1. **Send a message in Messages.app** - it should be forwarded to the bot
2. **Check health endpoint**:
   ```bash
   curl http://localhost:3000/health
   ```
3. **Check detailed status**:
   ```bash
   curl http://localhost:3000/status
   ```

## Troubleshooting

### "WebSocket is not available"
- Make sure you're using Bun (not Node.js)
- Bun has built-in WebSocket support

### "Full Disk Access" errors
- Grant Full Disk Access in System Settings
- Restart your terminal/IDE after granting access

### Messages not sending
- Check that Messages.app is running
- Verify your `BOT_HEADERS_JSON` has a valid `auth` token
- Check logs for errors

### WebSocket connection fails
- Verify `BOT_WS_URL` is correct
- Check `/etc/hosts` entries if using internal DNS
- Ensure network connectivity to the bot server

## Next Steps

- Review `README.md` for detailed documentation
- Check `src/` for code structure
- Customize message handling in `bridge-service.ts`
