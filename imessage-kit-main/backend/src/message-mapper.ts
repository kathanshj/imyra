/**
 * Message mapping between iMessage and Bot protocols
 */

import type { Message } from '../../src/types/message'
import type { BotPayload, BotResponse } from './types'
import type { BridgeConfig } from './types'
import type { StateManager } from './state-manager'

/**
 * Message mapper for translating between iMessage and Bot formats
 */
export class MessageMapper {
    private config: BridgeConfig
    private state: StateManager

    constructor(config: BridgeConfig, state: StateManager) {
        this.config = config
        this.state = state
    }


    /**
     * Build bot payload from iMessage
     * Uses NEW_CHAT for first message, POST_MESSAGE for subsequent messages
     */
    buildBotPayload(msg: Message): BotPayload | null {
        // Skip empty messages
        if (!msg.text || msg.text.trim().length === 0) {
            return null
        }

        // Skip reactions
        if (msg.isReaction) {
            return null
        }

        const now = Date.now()
        // Generate tempId (can be timestamp or UUID-like string)
        const tempId = `${now}-${Math.random().toString(36).substring(2, 9)}`

        // Store tempId -> chatId mapping for response routing
        this.state.setTraceToChat(tempId, msg.chatId)

        // Get existing conversation ID if available
        const conversationId = this.state.getConversationFromChat(msg.chatId)

        // Use POST_MESSAGE if we have a conversationId, otherwise NEW_CHAT
        const eventType = conversationId ? 'POST_MESSAGE' : 'NEW_CHAT'

        const payload: BotPayload = {
            eventType,
            uiMetadata: {
                tempId
            },
            data: {
                context: this.config.bot.context,
                message: {
                    role: 'USER',
                    lang: this.config.bot.lang,
                    content: [{ type: 'TEXT', value: msg.text }]
                },
                expertMetadata: this.config.bot.contextMetadata || {}
            },
            headers: {
                ...this.config.bot.headers
            }
        }

        // Add conversationId for POST_MESSAGE
        if (eventType === 'POST_MESSAGE' && conversationId) {
            payload.data.conversationId = conversationId
        }

        return payload
    }

    /**
     * Extract text from bot response
     * Based on actual API: data.message.content[] where type === "TEXT" and value contains text
     */
    extractText(payload: BotResponse): string | null {
        // Extract from data.message.content array (actual API format)
        const content = payload?.data?.message?.content
        if (Array.isArray(content)) {
            const texts = content
                .filter((item) => item?.type === 'TEXT' && typeof item.value === 'string')
                .map((item) => item.value!.trim())
                .filter(Boolean)
            if (texts.length > 0) {
                return texts.join('\n')
            }
        }

        // Fallback: Try conversationUpdate.lastMessage.content (if present)
        const lastMessageContent = payload?.data?.conversationUpdate?.lastMessage?.content ??
                                   payload?.conversationUpdate?.lastMessage?.content
        if (Array.isArray(lastMessageContent)) {
            const texts = lastMessageContent
                .filter((item) => item?.type === 'TEXT' && typeof item.value === 'string')
                .map((item) => item.value!.trim())
                .filter(Boolean)
            if (texts.length > 0) {
                return texts.join('\n')
            }
        }

        return null
    }

    /**
     * Resolve chat ID from bot response
     * Uses tempId mapping (from uiMetadata) or conversationId mapping
     */
    resolveChatId(payload: BotResponse): string | null {
        // Priority 1: Use tempId from uiMetadata (matches the tempId we sent)
        const tempId = payload?.uiMetadata?.tempId
        if (tempId && typeof tempId === 'string') {
            const chatId = this.state.getChatFromTrace(tempId)
            if (chatId) {
                console.log(`[bridge] Found chatId via tempId mapping: ${tempId} -> ${chatId}`)
                return chatId
            }
        }

        // Priority 2: Use conversationId mapping (if we have it stored)
        const conversationId = payload?.data?.conversationId ?? 
                               payload?.data?.conversationUpdate?.id ??
                               payload?.conversationUpdate?.id ??
                               null
        if (conversationId && typeof conversationId === 'string') {
            const chatId = this.state.getChatFromConversation(conversationId)
            if (chatId) {
                console.log(`[bridge] Found chatId via conversationId mapping: ${conversationId} -> ${chatId}`)
                return chatId
            }
        }

        console.log(`[bridge] Could not resolve chatId. tempId: ${tempId}, conversationId: ${conversationId}`)
        return null
    }

    /**
     * Update conversation mappings from bot response
     * Extracts conversationId from NEW_CHAT_CREATED or NEW_MESSAGE responses
     */
    updateConversationMaps(payload: BotResponse, chatId: string | null): void {
        if (!chatId) return

        // Extract conversationId from various locations
        const conversationId = 
            payload?.data?.conversationId ??                    // NEW_CHAT_CREATED or NEW_MESSAGE
            payload?.data?.conversationUpdate?.id ??             // NEW_MESSAGE conversationUpdate
            payload?.conversationUpdate?.id ??                   // Alternative location
            null

        if (conversationId && typeof conversationId === 'string') {
            this.state.setChatToConversation(chatId, conversationId)
        }
    }

    /**
     * Check if this is a bot reply (ASSISTANT_REPLY) vs ACK
     * Only process NEW_MESSAGE with eventType === "ASSISTANT_REPLY"
     */
    isBotReply(payload: BotResponse): boolean {
        // Must be NEW_MESSAGE event
        if (payload.eventType !== 'NEW_MESSAGE') {
            return false
        }

        // Must have ASSISTANT_REPLY in data.eventType (actual bot reply, not ACK)
        if (payload.data?.eventType === 'ASSISTANT_REPLY') {
            return true
        }

        // Also check if message role is ASSISTANT (fallback)
        if (payload.data?.message?.role === 'ASSISTANT') {
            return true
        }

        return false
    }
}
