# Bot API Integration Guide

This document explains how the bridge integrates with the actual bot WebSocket API based on the official API documentation.

## API Flow

### 1. First Message (New Conversation)

**Request: NEW_CHAT**
```json
{
  "eventType": "NEW_CHAT",
  "uiMetadata": { "tempId": "..." },
  "data": {
    "context": {...},
    "message": {
      "role": "USER",
      "content": [{"type": "TEXT", "value": "..."}]
    }
  }
}
```

**Response: NEW_CHAT_CREATED**
```json
{
  "eventType": "NEW_CHAT_CREATED",
  "data": {
    "conversationId": "...",
    "messages": {...}
  }
}
```

**Action**: Extract `conversationId` and store mapping `chatId -> conversationId`

### 2. Subsequent Messages (Existing Conversation)

**Request: POST_MESSAGE**
```json
{
  "eventType": "POST_MESSAGE",
  "uiMetadata": { "tempId": "..." },
  "data": {
    "conversationId": "...",
    "message": {
      "role": "USER",
      "content": [{"type": "TEXT", "value": "..."}]
    }
  }
}
```

**Response: NEW_MESSAGE (ACK)**
```json
{
  "eventType": "NEW_MESSAGE",
  "data": {
    "conversationId": "...",
    "message": {...}
  }
}
```
**Action**: Ignore this - it's just an acknowledgment

**Response: NEW_MESSAGE (ASSISTANT_REPLY)**
```json
{
  "eventType": "NEW_MESSAGE",
  "data": {
    "eventType": "ASSISTANT_REPLY",  // ← Key identifier!
    "conversationId": "...",
    "message": {
      "role": "ASSISTANT",
      "content": [{"type": "TEXT", "value": "Bot reply text"}]
    }
  }
}
```
**Action**: Extract text and send to iMessage

## Key Implementation Details

### 1. Event Type Detection

We only process `NEW_MESSAGE` events where `data.eventType === "ASSISTANT_REPLY"`:

```typescript
isBotReply(payload: BotResponse): boolean {
  if (payload.eventType !== 'NEW_MESSAGE') return false
  return payload.data?.eventType === 'ASSISTANT_REPLY' ||
         payload.data?.message?.role === 'ASSISTANT'
}
```

### 2. Text Extraction

Text is always in `data.message.content[]` array:

```typescript
extractText(payload: BotResponse): string | null {
  const content = payload?.data?.message?.content
  if (Array.isArray(content)) {
    const texts = content
      .filter(item => item?.type === 'TEXT' && typeof item.value === 'string')
      .map(item => item.value!.trim())
      .filter(Boolean)
    if (texts.length > 0) return texts.join('\n')
  }
  return null
}
```

### 3. Chat ID Resolution

We use `tempId` from `uiMetadata` to map responses back to chats:

```typescript
resolveChatId(payload: BotResponse): string | null {
  // Priority 1: tempId mapping (matches what we sent)
  const tempId = payload?.uiMetadata?.tempId
  if (tempId) {
    return this.state.getChatFromTrace(tempId)
  }
  
  // Priority 2: conversationId mapping
  const conversationId = payload?.data?.conversationId
  if (conversationId) {
    return this.state.getChatFromConversation(conversationId)
  }
  
  return null
}
```

### 4. Conversation ID Tracking

When we receive `NEW_CHAT_CREATED`, we extract and store the `conversationId`:

```typescript
if (eventType === 'NEW_CHAT_CREATED') {
  const chatId = this.mapper.resolveChatId(payload)
  if (chatId && payload.data?.conversationId) {
    this.mapper.updateConversationMaps(payload, chatId)
  }
}
```

Then for subsequent messages, we use `POST_MESSAGE` with the stored `conversationId`.

## Message Flow Diagram

```
iMessage → Bridge → Bot
   ↓         ↓        ↓
User msg  NEW_CHAT  NEW_CHAT_CREATED
              ↓        ↓
         Store convId  Extract convId
              ↓
   User msg  POST_MESSAGE  NEW_MESSAGE (ACK) → Ignore
              ↓              ↓
         POST_MESSAGE  NEW_MESSAGE (ASSISTANT_REPLY)
              ↓              ↓
         Extract text → Send to iMessage
```

## Supported Events

| Event Type | Process? | Action |
|------------|----------|--------|
| `NEW_CHAT_CREATED` | Yes | Extract `conversationId`, update mapping |
| `NEW_MESSAGE` (ACK) | No | Ignore (no `data.eventType`) |
| `NEW_MESSAGE` (ASSISTANT_REPLY) | Yes | Extract text, send to iMessage |
| `HEART_BEAT` | No | Log only |
| `ACK` | No | Log only |
| `TITLE_UPDATE` | No | Log only |

## Testing

To test the integration:

1. Send a message in Messages.app
2. Check logs for:
   - `NEW_CHAT` or `POST_MESSAGE` sent
   - `NEW_CHAT_CREATED` or `NEW_MESSAGE` received
   - Text extracted and sent back to iMessage

3. Enable debug logging:
   ```bash
   LOG_LEVEL=debug bun run start
   ```

## Troubleshooting

### Messages not being sent to bot
- Check WebSocket connection status
- Verify `BOT_HEADERS_JSON` has valid `auth` token
- Check logs for payload format

### Bot replies not appearing in iMessage
- Verify `NEW_MESSAGE` has `data.eventType === "ASSISTANT_REPLY"`
- Check if `tempId` mapping is working
- Verify text extraction from `data.message.content[]`

### Conversation ID not being tracked
- Check if `NEW_CHAT_CREATED` is being received
- Verify `conversationId` extraction
- Check state mappings in debug logs
