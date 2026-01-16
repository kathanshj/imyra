# System Architecture

## Overview

The iMessage Bot Bridge is a complete backend system that connects macOS Messages.app to a remote bot via WebSocket, enabling bi-directional communication.

## Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Bridge Service                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   iMessage   │  │   Message     │  │   WebSocket  │     │
│  │     SDK      │  │   Mapper      │  │   Client     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│         │                 │                 │              │
│         └─────────────────┼─────────────────┘             │
│                           │                                │
│                  ┌────────▼────────┐                       │
│                  │  State Manager  │                        │
│                  └─────────────────┘                       │
└─────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
┌─────────────────┐          ┌─────────────────┐
│  Messages.app   │          │  Bot WebSocket  │
│   (macOS)       │          │   (Remote)      │
└─────────────────┘          └─────────────────┘
```

## Components

### 1. BridgeService (`bridge-service.ts`)
**Purpose**: Main orchestrator that coordinates all components

**Responsibilities**:
- Initialize and manage iMessage SDK
- Coordinate message flow between iMessage and WebSocket
- Handle service lifecycle (start/stop)
- Provide status information

**Key Methods**:
- `start()`: Initialize and start the bridge
- `stop()`: Gracefully shutdown all components
- `handleIMessage()`: Process incoming iMessage
- `handleBotMessage()`: Process incoming bot response

### 2. WebSocketClient (`websocket-client.ts`)
**Purpose**: Manage WebSocket connection with auto-reconnection

**Features**:
- Automatic reconnection with exponential backoff
- Message queue for offline resilience
- Connection state management
- Event handlers for open/close/error

**Key Methods**:
- `connect()`: Establish WebSocket connection
- `send()`: Send message (queue if disconnected)
- `disconnect()`: Close connection and cleanup
- `flushQueue()`: Send queued messages when reconnected

### 3. MessageMapper (`message-mapper.ts`)
**Purpose**: Translate between iMessage and Bot message formats

**Responsibilities**:
- Convert iMessage `Message` to Bot `NEW_CHAT` payload
- Extract text from Bot responses
- Resolve chat IDs from bot responses
- Update conversation mappings

**Key Methods**:
- `buildBotPayload()`: Convert iMessage to bot format
- `extractText()`: Extract text from bot response
- `resolveChatId()`: Find chat ID from bot response
- `updateConversationMaps()`: Maintain conversation mappings

### 4. StateManager (`state-manager.ts`)
**Purpose**: Manage state mappings for message routing

**State Maps**:
- `traceToChat`: Map trace IDs to chat IDs
- `chatToConversation`: Map chat IDs to conversation IDs
- `conversationToChat`: Reverse mapping for conversation IDs

**Key Methods**:
- `setTraceToChat()`: Store trace → chat mapping
- `getChatFromTrace()`: Retrieve chat from trace
- `setChatToConversation()`: Store chat → conversation mapping
- `getStats()`: Get mapping statistics

### 5. Config (`config.ts`)
**Purpose**: Load and validate configuration from environment

**Configuration Sources**:
- Environment variables
- JSON strings in env vars (for complex objects)
- Default values

**Key Functions**:
- `loadConfig()`: Load all configuration
- `validateConfig()`: Validate configuration

### 6. HealthServer (`server.ts`)
**Purpose**: Optional HTTP server for monitoring

**Endpoints**:
- `GET /health`: Basic health check
- `GET /status`: Detailed status with metrics
- `GET /`: Service information

## Message Flow

### Inbound: iMessage → Bot

```
1. User sends message in Messages.app
   ↓
2. IMessageSDK.startWatching() detects new message
   ↓
3. BridgeService.handleIMessage() receives Message
   ↓
4. MessageMapper.buildBotPayload() converts to BotPayload
   ↓
5. StateManager.setTraceToChat() stores trace mapping
   ↓
6. WebSocketClient.send() sends to bot
   ↓
7. Bot receives NEW_CHAT event
```

### Outbound: Bot → iMessage

```
1. Bot sends response via WebSocket
   ↓
2. WebSocketClient receives message
   ↓
3. BridgeService.handleBotMessage() processes response
   ↓
4. MessageMapper.resolveChatId() finds target chat
   ↓
5. MessageMapper.extractText() extracts message text
   ↓
6. MessageMapper.updateConversationMaps() updates mappings
   ↓
7. IMessageSDK.send() sends to Messages.app
   ↓
8. User receives message in Messages.app
```

## Data Structures

### BotPayload
```typescript
{
  eventType: "NEW_CHAT",
  uiMetadata: {
    tempId: string,
    clientTraceId: string
  },
  data: {
    context: {...},
    botMetadata: {
      conversationId: string | null
    },
    message: {
      content: [{ type: "TEXT", value: string }],
      role: "USER"
    }
  },
  headers: {...}
}
```

### BotResponse
```typescript
{
  data?: {
    message?: {
      content?: Array<{ type: string, value?: string }>,
      text?: string
    },
    botMetadata?: {
      conversationId?: string
    }
  },
  uiMetadata?: {
    clientTraceId?: string
  },
  headers?: {
    uuid?: string
  }
}
```

## Error Handling

### WebSocket Errors
- Automatic reconnection with exponential backoff
- Message queue prevents message loss during disconnection
- Maximum queue size prevents memory issues

### iMessage Errors
- Logged but don't stop the service
- Failed sends are logged with chat ID

### Configuration Errors
- Validated at startup
- Service exits with error code if invalid

## State Management

### In-Memory State
- All mappings stored in memory
- Lost on restart (can be extended to persist)

### Mapping Lifecycle
1. Trace ID created when sending to bot
2. Conversation ID received from bot response
3. Mappings updated for future messages
4. Used to route bot responses back to correct chat

## Security Considerations

### Current Implementation
- Local-only execution
- Auth tokens in environment variables
- Sensitive data redaction in logs (optional)

### Future Enhancements
- Token rotation
- Encrypted state persistence
- Rate limiting
- Message validation

## Performance

### Message Throughput
- Limited by WebSocket connection speed
- Queue prevents blocking on slow connections
- Concurrent message handling

### Memory Usage
- Bounded queue (default: 200 messages)
- In-memory mappings (minimal overhead)
- No persistent storage

## Extensibility

### Adding Features
1. **Custom Message Handlers**: Extend `BridgeService`
2. **Persistence**: Add to `StateManager`
3. **Additional Endpoints**: Extend `HealthServer`
4. **Custom Payloads**: Extend `MessageMapper`

### Plugin Architecture
- Modular design allows easy extension
- Each component can be replaced independently
- Type-safe interfaces throughout
