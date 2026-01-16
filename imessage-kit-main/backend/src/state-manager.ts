/**
 * State management for chat and conversation mappings
 */

import type { StateMappings } from './types'

/**
 * Manages state mappings between iMessage chats and bot conversations
 */
export class StateManager {
    private traceToChat: Map<string, string> = new Map()
    private chatToConversation: Map<string, string> = new Map()
    private conversationToChat: Map<string, string> = new Map()

    /**
     * Get all mappings (for debugging/export)
     */
    getMappings(): StateMappings {
        return {
            traceToChat: new Map(this.traceToChat),
            chatToConversation: new Map(this.chatToConversation),
            conversationToChat: new Map(this.conversationToChat)
        }
    }

    /**
     * Map a trace ID to a chat ID
     */
    setTraceToChat(traceId: string, chatId: string): void {
        this.traceToChat.set(traceId, chatId)
    }

    /**
     * Get chat ID from trace ID
     */
    getChatFromTrace(traceId: string): string | null {
        return this.traceToChat.get(traceId) || null
    }

    /**
     * Map a chat ID to a conversation ID
     */
    setChatToConversation(chatId: string, conversationId: string): void {
        this.chatToConversation.set(chatId, conversationId)
        this.conversationToChat.set(conversationId, chatId)
    }

    /**
     * Get conversation ID from chat ID
     */
    getConversationFromChat(chatId: string): string | null {
        return this.chatToConversation.get(chatId) || null
    }

    /**
     * Get chat ID from conversation ID
     */
    getChatFromConversation(conversationId: string): string | null {
        return this.conversationToChat.get(conversationId) || null
    }

    /**
     * Clear all mappings
     */
    clear(): void {
        this.traceToChat.clear()
        this.chatToConversation.clear()
        this.conversationToChat.clear()
    }

    /**
     * Get statistics
     */
    getStats() {
        return {
            traceMappings: this.traceToChat.size,
            conversationMappings: this.chatToConversation.size
        }
    }
}
