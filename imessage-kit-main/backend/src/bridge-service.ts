/**
 * Main bridge service connecting iMessage to Bot WebSocket
 */

import { IMessageSDK, type Message } from '../../src'
import type { BridgeConfig, BotResponse } from './types'
import { WebSocketClient } from './websocket-client'
import { MessageMapper } from './message-mapper'
import { StateManager } from './state-manager'

/**
 * Main bridge service
 */
export class BridgeService {
    private sdk: IMessageSDK
    private wsClient: WebSocketClient
    private mapper: MessageMapper
    private state: StateManager
    private config: BridgeConfig
    private isRunning = false

    constructor(config: BridgeConfig) {
        this.config = config
        // Configure SDK to exclude own messages (we only want messages FROM others, not our own)
        this.sdk = new IMessageSDK({
            watcher: {
                excludeOwnMessages: true,
                unreadOnly: false, // Watch all messages, not just unread
                pollInterval: 2000 // Poll every 2 seconds
            },
            debug: config.logging.level === 'debug' // Enable SDK debug if logging is debug
        })
        this.state = new StateManager()
        this.wsClient = new WebSocketClient(config)
        this.mapper = new MessageMapper(config, this.state)

        // Setup WebSocket handlers
        this.wsClient.onMessage((data) => this.handleBotMessage(data as BotResponse))
        this.wsClient.onStateChange((state) => {
            console.log(`[bridge] WebSocket state: ${state}`)
        })
    }

    /**
     * Start the bridge service
     */
    async start(): Promise<void> {
        if (this.isRunning) {
            console.warn('[bridge] Service already running')
            return
        }

        console.log('[bridge] Starting bridge service...')

        // Start watching iMessage
        console.log('[bridge] Starting iMessage watcher...')
        await this.sdk.startWatching({
            onMessage: async (msg) => {
                await this.handleIMessage(msg)
            },
            onError: (error) => {
                console.error('[bridge] ❌ iMessage watcher error:', error)
                console.error('[bridge] Make sure Full Disk Access is granted to your terminal/IDE')
            }
        })
        console.log('[bridge] ✅ iMessage watcher started (polling for new messages)')

        // Connect WebSocket
        this.wsClient.connect()

        this.isRunning = true
        console.log('[bridge] Bridge service started')
    }

    /**
     * Stop the bridge service
     */
    async stop(): Promise<void> {
        if (!this.isRunning) {
            return
        }

        console.log('[bridge] Stopping bridge service...')

        await this.sdk.stopWatching()
        this.wsClient.disconnect()
        await this.sdk.close()

        this.isRunning = false
        console.log('[bridge] Bridge service stopped')
    }

    /**
     * Handle incoming iMessage
     */
    private async handleIMessage(msg: Message): Promise<void> {
        // Always log that we received a message (for debugging)
        console.log(`[bridge] 📨 Received iMessage from ${msg.sender}: ${msg.text?.substring(0, 50) || '(no text)'}`)
        
        const payload = this.mapper.buildBotPayload(msg)
        if (!payload) {
            console.log(`[bridge] ⚠️  Message skipped (empty or reaction): ${msg.text ? 'has text' : 'no text'}, isReaction: ${msg.isReaction}`)
            return
        }

        const logText = this.config.logging.redactSensitive && msg.text
            ? msg.text.substring(0, 50) + (msg.text.length > 50 ? '...' : '')
            : msg.text

        // Always log when forwarding to bot
        console.log(`[bridge] ➡️  iMessage -> Bot: ${msg.chatId}: ${logText}`)

        this.wsClient.send(payload)
    }

    /**
     * Handle incoming bot message
     */
    private async handleBotMessage(payload: BotResponse): Promise<void> {
        // Always log bot responses for debugging
        console.log('[bridge] 🔵 Received bot response:', payload.eventType || 'unknown event')
        
        // Log full bot response for debugging
        if (this.config.logging.level === 'debug') {
            console.log('[bridge] ===== RAW BOT RESPONSE =====')
            console.log(JSON.stringify(payload, null, 2))
            console.log('[bridge] ===========================')
        } else {
            // Even in info mode, log key details
            console.log('[bridge] Bot response data:', {
                eventType: payload.eventType,
                hasData: !!payload.data,
                hasMessage: !!payload.data?.message,
                hasEventType: !!payload.data?.eventType
            })
        }

        const eventType = payload.eventType

        // Handle NEW_CHAT_CREATED - extract conversationId
        if (eventType === 'NEW_CHAT_CREATED') {
            console.log('[bridge] ✅ NEW_CHAT_CREATED received')
            const chatId = this.mapper.resolveChatId(payload)
            if (chatId && payload.data?.conversationId) {
                this.mapper.updateConversationMaps(payload, chatId)
                console.log(`[bridge] 💾 Stored conversationId: ${payload.data.conversationId} for chat: ${chatId}`)
            } else {
                console.log('[bridge] ⚠️  NEW_CHAT_CREATED but could not resolve chatId or conversationId')
            }
            return // Don't send message, just update mapping
        }

        // Handle NEW_MESSAGE - only process ASSISTANT_REPLY (ignore ACK)
        if (eventType === 'NEW_MESSAGE') {
            console.log('[bridge] 📩 NEW_MESSAGE received')
            
            // Check if this is a bot reply or just an ACK
            const isReply = this.mapper.isBotReply(payload)
            console.log(`[bridge] Is bot reply? ${isReply} (data.eventType: ${payload.data?.eventType}, role: ${payload.data?.message?.role})`)
            
            // Skip ACK messages (no eventType in data)
            if (!isReply) {
                console.log('[bridge] ⏭️  Skipping NEW_MESSAGE ACK (not ASSISTANT_REPLY)')
                return
            }

            console.log('[bridge] ✅ Processing ASSISTANT_REPLY')
            const chatId = this.mapper.resolveChatId(payload)
            console.log(`[bridge] Resolved chatId: ${chatId || 'NOT FOUND'}`)
            
            this.mapper.updateConversationMaps(payload, chatId)

            const text = this.mapper.extractText(payload)
            console.log(`[bridge] Extracted text: ${text ? `"${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"` : 'NOT FOUND'}`)
            
            if (!chatId || !text) {
                console.log('[bridge] ❌ Bot message skipped:', {
                    hasChatId: !!chatId,
                    hasText: !!text,
                    eventType: payload.data?.eventType,
                    role: payload.data?.message?.role,
                    tempId: payload.uiMetadata?.tempId,
                    conversationId: payload.data?.conversationId
                })
                // Log full payload for debugging
                console.log('[bridge] Full payload:', JSON.stringify(payload, null, 2))
                return
            }

            try {
                // Send message - will use default iMessage account (kathanshjain28@gmail.com)
                console.log(`[bridge] 📤 Sending bot response to iMessage: ${chatId}`)
                await this.sdk.send(chatId, text)

                const logText = this.config.logging.redactSensitive
                    ? text.substring(0, 50) + (text.length > 50 ? '...' : '')
                    : text

                console.log(`[bridge] ✅ Bot -> iMessage (from: kathanshjain28@gmail.com): ${chatId}: ${logText}`)
            } catch (error) {
                console.error(`[bridge] ❌ Failed to send message to ${chatId}:`, error)
                console.error(`[bridge] Make sure Messages.app is running and kathanshjain28@gmail.com is your default iMessage account`)
            }
            return
        }

        // Handle other events (HEART_BEAT, ACK, etc.) - just log
        if (this.config.logging.level === 'debug') {
            console.log(`[bridge] Received event: ${eventType} (not processed)`)
        }
    }

    /**
     * Get service status
     */
    getStatus() {
        return {
            running: this.isRunning,
            wsState: this.wsClient.getState(),
            wsConnected: this.wsClient.isConnected(),
            queueStats: this.wsClient.getQueueStats(),
            stateStats: this.state.getStats()
        }
    }

    /**
     * Get state manager (for debugging)
     */
    getStateManager(): StateManager {
        return this.state
    }
}
