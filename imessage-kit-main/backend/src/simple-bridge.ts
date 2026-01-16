/**
 * Simple iMessage Bot Bridge
 * 
 * Flow:
 * 1. User sends message to kathanshjain28@gmail.com
 * 2. Send to bot via WebSocket (NEW_CHAT)
 * 3. Receive bot response (NEW_MESSAGE with ASSISTANT_REPLY)
 * 4. Extract text from content array
 * 5. Send back to user
 */

// Type declaration for process
declare const process: {
    env: Record<string, string | undefined>
    on: (event: string, handler: () => void | Promise<void>) => void
    exit: (code?: number) => never
}

import { IMessageSDK, type Message } from '../../src'

// Configuration
const BOT_WS_URL = process.env.BOT_WS_URL || 'wss://apolloalpha.makemytrip.com/travelplex/ws/websocket'
const BOT_HEADERS = {
    "request-id": "3a7adbb6-e0a7-46f0-b075-4aea76d06f95",
    "session-id": "61ecebff-f6cf-4385-aa40-91d834329195",
    "journey-id": "61ecebff-f6cf-4385-aa40-91d834329195",
    "org": "MMT",
    "auth": process.env.BOT_AUTH || "MAT1e9636d3dd111877672615e66db90c10221d94440e20791e7a882ed0701ea2df7c342a421b034d996a14e32b70fa5297bP",
    "uuid": "",
    "profileType": "PERSONAL",
    "deviceId": "7728b678-b85e-4a83-901d-1a3fbe3f8af2",
    "deviceType": "pwa",
    "platform": "pwa",
    "os": "Mac OS",
    "osVersion": "10.15.7",
    "timezone": "Asia/Kolkata",
    "lang": "en",
    "Content-Type": "application/json",
    "uiVersion": "travelplex_newUI",
    "travelplexPage": "chat:home_page|travelplex",
    "test": "travelplex",
    "trafficSource": "myra",
    "selectedSttLanguage": "en-IN",
    "supportedNodes": "{\"multiLanguageSupported\":true}"
}

const sdk = new IMessageSDK({
    watcher: {
        excludeOwnMessages: true,
        unreadOnly: false,
        pollInterval: 2000
    }
})

let ws: WebSocket | null = null
let tempIdToChatId = new Map<string, string>()

// Connect WebSocket
function connectWebSocket() {
    ws = new WebSocket(BOT_WS_URL)
    
    ws.onopen = () => {
        console.log('✅ Connected to bot WebSocket')
    }
    
    ws.onmessage = async (event) => {
        try {
            const response = JSON.parse(event.data as string)
            await handleBotResponse(response)
        } catch (error) {
            console.error('❌ Error parsing bot response:', error)
        }
    }
    
    ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error)
    }
    
    ws.onclose = () => {
        console.log('⚠️  WebSocket closed, reconnecting...')
        setTimeout(connectWebSocket, 2000)
    }
}

// Handle bot response
async function handleBotResponse(response: any) {
    console.log('📥 Bot response:', response.eventType)
    
    // Handle NEW_CHAT_CREATED - store conversationId
    if (response.eventType === 'NEW_CHAT_CREATED') {
        const tempId = response.uiMetadata?.tempId
        const conversationId = response.data?.conversationId
        const chatId = tempId ? tempIdToChatId.get(tempId) : null
        
        if (chatId && conversationId) {
            console.log(`💾 Stored conversationId: ${conversationId} for chat: ${chatId}`)
            // Store for future messages
            tempIdToChatId.set(conversationId, chatId)
        }
        return
    }
    
    // Handle NEW_MESSAGE with ASSISTANT_REPLY
    if (response.eventType === 'NEW_MESSAGE' && response.data?.eventType === 'ASSISTANT_REPLY') {
        console.log('✅ Received ASSISTANT_REPLY')
        
        // Extract text from content array
        const content = response.data?.message?.content || []
        const textParts: string[] = []
        
        for (const item of content) {
            if (item.type === 'TEXT' && item.value) {
                textParts.push(item.value)
            }
        }
        
        if (textParts.length === 0) {
            console.log('⚠️  No TEXT content found in bot response')
            return
        }
        
        const botText = textParts.join('\n\n')
        console.log(`📝 Extracted text: ${botText.substring(0, 100)}...`)
        
        // Find chatId from tempId or conversationId
        const tempId = response.uiMetadata?.tempId
        const conversationId = response.data?.conversationId
        let chatId = tempId ? tempIdToChatId.get(tempId) : null
        
        if (!chatId && conversationId) {
            chatId = tempIdToChatId.get(conversationId) || null
        }
        
        if (!chatId) {
            console.log('❌ Could not find chatId for response')
            console.log('   tempId:', tempId)
            console.log('   conversationId:', conversationId)
            return
        }
        
        // Send to user
        try {
            await sdk.send(chatId, botText)
            console.log(`✅ Sent bot response to user: ${chatId}`)
            console.log(`📤 Message: ${botText.substring(0, 50)}...`)
        } catch (error) {
            console.error(`❌ Failed to send to ${chatId}:`, error)
        }
    }
}

// Handle incoming iMessage
async function handleIMessage(msg: Message) {
    // Only process messages TO kathanshjain28@gmail.com (from others)
    if (!msg.text || msg.isReaction) {
        return
    }
    
    console.log(`📨 Received message from ${msg.sender}: ${msg.text}`)
    
    // Generate tempId
    const now = Date.now()
    const tempId = String(now)
    const clientTraceId = `${now}-${Math.floor(Math.random() * 1000)}`
    
    // Store mapping
    tempIdToChatId.set(tempId, msg.chatId)
    tempIdToChatId.set(clientTraceId, msg.chatId)
    
    // Build NEW_CHAT payload
    const payload = {
        "eventType": "NEW_CHAT",
        "uiMetadata": {
            "tempId": tempId,
            "clientTraceId": clientTraceId
        },
        "data": {
            "context": {
                "lob": "COMMONS",
                "lobCategory": "COMMONS",
                "view": "my_account_landing",
                "prevPage": null,
                "platform": "pwa"
            },
            "expertMetadata": {},
            "contextMetadata": {
                "pageContext": {
                    "lob": "COMMONS",
                    "lobCategory": "COMMONS",
                    "pageName": "my_account_landing",
                    "prevPageName": null
                },
                "searchContext": {}
            },
            "botMetadata": {
                "conversationId": null
            },
            "message": {
                "isDraft": true,
                "lang": "en-IN",
                "id": tempId,
                "createdAt": now,
                "content": [
                    {
                        "type": "TEXT",
                        "value": msg.text
                    }
                ],
                "role": "USER"
            },
            "messageSource": "TEXT"
        },
        "headers": BOT_HEADERS
    }
    
    // Send to bot
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload))
        console.log(`➡️  Sent to bot: ${msg.text.substring(0, 50)}...`)
    } else {
        console.error('❌ WebSocket not connected')
    }
}

// Start
async function main() {
    console.log('🚀 Starting Simple iMessage Bot Bridge...')
    console.log('📧 Listening for messages to kathanshjain28@gmail.com')
    console.log('')
    
    // Connect WebSocket
    connectWebSocket()
    
    // Start watching iMessage
    await sdk.startWatching({
        onMessage: async (msg) => {
            await handleIMessage(msg)
        },
        onError: (error) => {
            console.error('❌ iMessage watcher error:', error)
        }
    })
    
    console.log('✅ Bridge is running. Send a message to test!')
    console.log('')
}

// Run
main().catch(console.error)

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down...')
    await sdk.stopWatching()
    await sdk.close()
    if (ws) ws.close()
    process.exit(0)
})
