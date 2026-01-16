# iMessage Bot Bridge Backend

Complete backend service for bridging macOS iMessage to a remote bot via WebSocket.

## Features

- ✅ Bi-directional messaging (iMessage ↔ Bot)
- ✅ Automatic WebSocket reconnection with exponential backoff
- ✅ Message queue for offline resilience
- ✅ Chat/conversation ID mapping
- ✅ Health check HTTP server
- ✅ Configurable via environment variables
- ✅ Graceful shutdown
- ✅ Structured logging

## Prerequisites

1. **macOS** with Messages.app
2. **Full Disk Access** granted to your terminal/IDE
3. **Bun** runtime (recommended) or Node.js 18+
4. **Hosts file** configured (if using internal DNS):
   ```bash
   sudo vim /etc/hosts
   # Add:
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

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

### Required Configuration

- `BOT_WS_URL`: WebSocket URL for the bot
- `BOT_HEADERS_JSON`: JSON string with headers including `auth` token

### Optional Configuration

- `BOT_CONTEXT_JSON`: Bot context configuration
- `BOT_CONTEXT_METADATA_JSON`: Bot context metadata
- `BOT_LANG`: Language code (default: `en-IN`)
- `BOT_MESSAGE_SOURCE`: Message source (default: `TEXT`)
- `BOT_RECONNECT_MS`: Base reconnection delay (default: `1000ms`)
- `BOT_MAX_QUEUE`: Max queued messages (default: `200`)
- `SERVER_ENABLED`: Enable HTTP health server (default: `true`)
- `SERVER_PORT`: HTTP server port (default: `3000`)
- `LOG_LEVEL`: Logging level: `debug`, `info`, `warn`, `error` (default: `info`)
- `LOG_REDACT_SENSITIVE`: Redact sensitive data from logs (default: `true`)

## Usage

### Start the Bridge

```bash
bun run start
```

Or with watch mode for development:

```bash
bun run dev
```

### Health Check

If the HTTP server is enabled, check status:

```bash
# Health check
curl http://localhost:3000/health

# Detailed status
curl http://localhost:3000/status
```

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│  iMessage   │────────▶│ Bridge       │────────▶│ Bot         │
│  (macOS)    │         │ Service      │         │ WebSocket   │
│             │◀────────│              │◀────────│             │
└─────────────┘         └──────────────┘         └─────────────┘
                              │
                              ▼
                        ┌──────────────┐
                        │ Health       │
                        │ Server       │
                        └──────────────┘
```

### Components

- **BridgeService**: Main orchestrator
- **WebSocketClient**: WebSocket connection with auto-reconnect
- **MessageMapper**: Translates between iMessage and Bot formats
- **StateManager**: Manages chat/conversation ID mappings
- **HealthServer**: Optional HTTP server for monitoring

## Message Flow

### iMessage → Bot

1. User sends message in Messages.app
2. `IMessageSDK` detects new message
3. `MessageMapper` converts to bot payload format
4. `WebSocketClient` sends to bot
5. Trace ID mapped to chat ID for response routing

### Bot → iMessage

1. Bot sends response via WebSocket
2. `MessageMapper` extracts text and resolves chat ID
3. `IMessageSDK` sends message to iMessage
4. Conversation ID mapping updated for future messages

## Troubleshooting

### WebSocket Connection Issues

- Check `BOT_WS_URL` is correct
- Verify `/etc/hosts` entries if using internal DNS
- Check `auth` token in `BOT_HEADERS_JSON` is valid

### Messages Not Sending

- Verify Full Disk Access is granted
- Check logs for errors
- Ensure Messages.app is running
- Verify bot is responding on WebSocket

### Permission Errors

```bash
# Grant Full Disk Access:
# System Settings → Privacy & Security → Full Disk Access
# Add your terminal/IDE (e.g., Terminal, Cursor, VS Code)
```

## Development

### Project Structure

```
backend/
├── src/
│   ├── index.ts           # Main entry point
│   ├── config.ts          # Configuration management
│   ├── bridge-service.ts  # Main bridge service
│   ├── websocket-client.ts # WebSocket client
│   ├── message-mapper.ts   # Message translation
│   ├── state-manager.ts    # State management
│   ├── server.ts           # HTTP health server
│   └── types.ts            # TypeScript types
├── package.json
├── .env.example
└── README.md
```

### Adding Features

The bridge is modular and extensible:

- Add new message handlers in `bridge-service.ts`
- Extend `MessageMapper` for custom payload formats
- Add persistence to `StateManager` for state across restarts
- Extend `HealthServer` for additional endpoints

## License

MIT
