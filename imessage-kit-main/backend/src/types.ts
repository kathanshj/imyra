/**
 * Type definitions for the iMessage Bot Bridge
 */

import type { Message } from '../../src/types/message'

/**
 * Bot WebSocket payload structure (NEW_CHAT or POST_MESSAGE)
 */
export interface BotPayload {
    eventType: 'NEW_CHAT' | 'POST_MESSAGE'
    uiMetadata: {
        tempId: string
    }
    data: {
        context: Record<string, unknown>
        conversationId?: string // Only for POST_MESSAGE
        message: {
            role: 'USER'
            lang: string
            content: Array<{ type: 'TEXT'; value: string }>
        }
        expertMetadata?: Record<string, unknown>
        leadingQuestion?: string
    }
    headers: Record<string, unknown>
}

/**
 * Bot WebSocket response structure
 * Can be: NEW_CHAT_CREATED, NEW_MESSAGE, or other events
 */
export interface BotResponse {
    eventType?: 'NEW_CHAT_CREATED' | 'NEW_MESSAGE' | 'HEART_BEAT' | 'ACK' | 'TITLE_UPDATE' | string
    uiMetadata?: {
        tempId?: string
    }
    data?: {
        // For NEW_CHAT_CREATED
        conversationId?: string
        chatTitle?: string
        messages?: {
            id: string
            role: string
            createdAt: number
            lang: string
            content: Array<{ type: string; value: string }>
        }
        // For NEW_MESSAGE
        eventType?: 'ASSISTANT_REPLY' // Only present in actual bot reply, not ACK
        message?: {
            id?: string
            role?: 'USER' | 'ASSISTANT'
            createdAt?: number
            lang?: string
            content?: Array<{ type: string; value?: string }>
        }
        // Conversation update
        conversationUpdate?: {
            id?: string
            context?: Record<string, unknown>
            lastMessage?: {
                content?: Array<{ type: string; value?: string }>
                createdAt?: number
            }
        }
        suggestions?: string[]
        expertAssistData?: unknown
    }
    conversationUpdate?: {
        id?: string
        context?: Record<string, unknown>
        lastMessage?: {
            content?: Array<{ type: string; value?: string }>
            createdAt?: number
        }
    }
    success?: boolean
    headers?: {
        uuid?: string
    }
}

/**
 * Bridge configuration
 */
export interface BridgeConfig {
    bot: {
        wsUrl: string
        headers: Record<string, unknown>
        context: Record<string, unknown>
        contextMetadata: Record<string, unknown>
        lang: string
        messageSource: string
    }
    reconnect: {
        baseDelayMs: number
        maxDelayMs: number
    }
    queue: {
        maxSize: number
    }
    server?: {
        port: number
        enabled: boolean
    }
    logging: {
        level: 'debug' | 'info' | 'warn' | 'error'
        redactSensitive: boolean
    }
}

/**
 * State mappings for chat routing
 */
export interface StateMappings {
    traceToChat: Map<string, string>
    chatToConversation: Map<string, string>
    conversationToChat: Map<string, string>
}

/**
 * WebSocket connection state
 */
export type WSState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting'

/**
 * Bridge service events
 */
export interface BridgeEvents {
    onMessage: (msg: Message) => void | Promise<void>
    onBotMessage: (payload: BotResponse) => void | Promise<void>
    onError: (error: Error) => void
    onWSStateChange: (state: WSState) => void
}
