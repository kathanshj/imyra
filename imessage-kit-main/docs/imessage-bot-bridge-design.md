# iMessage Bot Bridge - System Design

## Goals
- Bridge local macOS Messages.app to a remote bot over WebSocket.
- Bi-directional messaging: iMessage -> bot, bot -> iMessage.
- Run locally first with minimal dependencies and clear configuration.

## Non-goals
- Cloud deployment hardening (later phase).
- Token rotation or enterprise auth (out of scope for now).
- Advanced iMessage features (threaded replies, typing indicators, etc.).

## High-level Architecture
- **iMessage SDK (local)**: `IMessageSDK` reads and sends messages on macOS.
- **Bridge Service (local)**: Watches iMessage, connects to bot WS, translates payloads.
- **Bot WebSocket (remote)**: Receives chat events and emits bot responses.
- **Optional Local API**: Health endpoint + metrics (for future ops).

## Data Flow
### Inbound (iMessage -> Bot)
1. `IMessageSDK.startWatching()` receives a new message.
2. Bridge builds a bot payload (`NEW_CHAT`) with headers/context.
3. Bridge sends payload over WS to bot.
4. Bridge caches `clientTraceId` and `chatId` mapping.

### Outbound (Bot -> iMessage)
1. Bot emits a message on WS.
2. Bridge extracts text and resolves `chatId` using `clientTraceId` or `conversationId`.
3. Bridge sends the reply to iMessage via `sdk.send(chatId, text)`.

## Message Mapping
### iMessage -> Bot Payload
- **Source**: `Message` from SDK.
- **Target**: Bot protocol `NEW_CHAT` event with headers + context.
- **Key fields**:
  - `uiMetadata.tempId`: local timestamp string.
  - `uiMetadata.clientTraceId`: unique trace for response routing.
  - `data.botMetadata.conversationId`: cached conversation id (if any).
  - `data.message.content`: array with `{ type: "TEXT", value: <text> }`.
  - `headers`: static or env-driven values.

### Bot -> iMessage
- Extract text from:
  - `data.message.content[]` entries of type `TEXT`, or
  - `data.message.text`, or
  - top-level `text`.
- Resolve chat routing:
  - Prefer `uiMetadata.clientTraceId` mapping.
  - Fallback to `data.botMetadata.conversationId` mapping.
  - Fallback to `headers.uuid` if the bot echoes it.

## State & Storage
In-memory maps (local only):
- `traceId -> chatId`
- `chatId -> conversationId`
- `conversationId -> chatId`

No persistent storage required for MVP. If needed later:
- Persist mappings to a local SQLite or JSON file for restarts.

## Reliability & Failure Handling
- WebSocket reconnect with exponential backoff.
- Outbound queue while WS is down (bounded size).
- Ignore reactions or empty-text messages.
- Graceful shutdown: stop watcher, close SDK, close WS.

## Configuration (ENV)
- `BOT_WS_URL`: WebSocket URL (default `wss://apolloalpha.makemytrip.com/travelplex/ws/websocket`).
- `BOT_HEADERS_JSON`: JSON string for headers (`auth`, `session-id`, etc.).
- `BOT_CONTEXT_JSON`: JSON string for `data.context`.
- `BOT_CONTEXT_METADATA_JSON`: JSON string for `data.contextMetadata`.
- `BOT_LANG`: language code for messages (default `en-IN`).
- `BOT_MESSAGE_SOURCE`: message source (default `TEXT`).
- `BOT_RECONNECT_MS`: base backoff in ms (default `1000`).
- `BOT_MAX_QUEUE`: max buffered outbound messages (default `200`).

## Security
- Keep the bridge local for now; do not expose to public networks.
- Store `auth` tokens in environment variables only.
- Redact sensitive headers from logs.

## Observability
- Log WS connection state and message routing.
- Add optional metrics in a future phase (prometheus, simple HTTP).

## Deployment (Local)
1. Ensure Full Disk Access for your IDE/terminal.
2. Add `/etc/hosts` entries if required for internal DNS.
3. Configure env vars and run the bridge with Bun.

## Future Enhancements
- Add local REST API for health and control.
- Add persistence of mappings across restarts.
- Add message deduplication and retry with ack.
- Add structured logging and tracing.
