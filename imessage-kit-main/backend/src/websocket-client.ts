/**
 * WebSocket client with automatic reconnection
 */

import type { BridgeConfig } from './types'
import type { WSState } from './types'

/**
 * WebSocket client with reconnection logic
 */
export class WebSocketClient {
    private ws: WebSocket | null = null
    private state: WSState = 'disconnected'
    private reconnectTimer: ReturnType<typeof setTimeout> | null = null
    private reconnectAttempts = 0
    private config: BridgeConfig
    private onMessageHandler: ((data: unknown) => void) | null = null
    private onStateChangeHandler: ((state: WSState) => void) | null = null
    private outboundQueue: string[] = []

    constructor(config: BridgeConfig) {
        this.config = config
    }

    /**
     * Get current connection state
     */
    getState(): WSState {
        return this.state
    }

    /**
     * Check if connected
     */
    isConnected(): boolean {
        return this.state === 'connected' && this.ws?.readyState === WebSocket.OPEN
    }

    /**
     * Set message handler
     */
    onMessage(handler: (data: unknown) => void): void {
        this.onMessageHandler = handler
    }

    /**
     * Set state change handler
     */
    onStateChange(handler: (state: WSState) => void): void {
        this.onStateChangeHandler = handler
    }

    /**
     * Update state and notify handler
     */
    private setState(newState: WSState): void {
        if (this.state !== newState) {
            this.state = newState
            if (this.onStateChangeHandler) {
                this.onStateChangeHandler(newState)
            }
        }
    }

    /**
     * Connect to WebSocket
     */
    connect(): void {
        if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) {
            return
        }

        this.setState('connecting')

        try {
            this.ws = new WebSocket(this.config.bot.wsUrl)

            this.ws.addEventListener('open', () => {
                this.setState('connected')
                this.reconnectAttempts = 0
                this.flushQueue()
                console.log('[ws] Connected to bot')
            })

            this.ws.addEventListener('message', (event) => {
                if (this.onMessageHandler) {
                    try {
                        const data = this.parseMessage(event.data)
                        console.log('[ws] 📥 Received WebSocket message')
                        if (this.config.logging.level === 'debug') {
                            console.log('[ws] Raw message:', JSON.stringify(data, null, 2))
                        }
                        this.onMessageHandler(data)
                    } catch (error) {
                        console.error('[ws] ❌ Error parsing message:', error)
                    }
                } else {
                    console.warn('[ws] ⚠️  Received message but no handler registered')
                }
            })

            this.ws.addEventListener('close', () => {
                this.setState('disconnected')
                this.scheduleReconnect()
                console.log('[ws] Connection closed')
            })

            this.ws.addEventListener('error', (error) => {
                console.error('[ws] WebSocket error:', error)
            })
        } catch (error) {
            console.error('[ws] Failed to create WebSocket:', error)
            this.setState('disconnected')
            this.scheduleReconnect()
        }
    }

    /**
     * Parse WebSocket message
     */
    private parseMessage(data: unknown): unknown {
        if (typeof data === 'string') {
            return JSON.parse(data)
        }
        if (data instanceof ArrayBuffer) {
            const text = new TextDecoder().decode(data)
            return JSON.parse(text)
        }
        if (data instanceof Blob) {
            // Blob needs to be read asynchronously, but we'll handle it synchronously for now
            throw new Error('Blob messages not supported')
        }
        return data
    }

    /**
     * Send message (queue if not connected)
     */
    send(payload: unknown): void {
        const json = JSON.stringify(payload)
        
        // Log what we're sending
        const payloadObj = payload as { eventType?: string; uiMetadata?: { tempId?: string } }
        console.log(`[ws] 📤 Sending to bot: ${payloadObj.eventType || 'unknown'} (tempId: ${payloadObj.uiMetadata?.tempId || 'none'})`)

        if (this.isConnected() && this.ws) {
            try {
                this.ws.send(json)
                if (this.config.logging.level === 'debug') {
                    console.log('[ws] Payload sent:', json.substring(0, 200) + (json.length > 200 ? '...' : ''))
                }
                return
            } catch (error) {
                console.error('[ws] ❌ Error sending message:', error)
            }
        }

        // Queue for later
        this.outboundQueue.push(json)
        if (this.outboundQueue.length > this.config.queue.maxSize) {
            this.outboundQueue.shift()
            console.warn(`[ws] Queue full, dropped oldest message (${this.outboundQueue.length} remaining)`)
        }
    }

    /**
     * Flush queued messages
     */
    private flushQueue(): void {
        if (!this.isConnected() || !this.ws) return

        let flushed = 0
        while (this.outboundQueue.length > 0) {
            const next = this.outboundQueue.shift()
            if (next) {
                try {
                    this.ws.send(next)
                    flushed += 1
                } catch (error) {
                    console.error('[ws] Error flushing queued message:', error)
                    // Re-queue if send failed
                    this.outboundQueue.unshift(next)
                    break
                }
            }
        }

        if (flushed > 0) {
            console.log(`[ws] Flushed ${flushed} queued messages`)
        }
    }

    /**
     * Schedule reconnection with exponential backoff
     */
    private scheduleReconnect(): void {
        if (this.reconnectTimer) return

        this.reconnectAttempts += 1
        const delay = Math.min(
            this.config.reconnect.maxDelayMs,
            this.config.reconnect.baseDelayMs * Math.pow(2, this.reconnectAttempts - 1)
        )

        this.setState('reconnecting')
        console.log(`[ws] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`)

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            this.connect()
        }, delay)
    }

    /**
     * Disconnect and cleanup
     */
    disconnect(): void {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }

        if (this.ws) {
            this.ws.close()
            this.ws = null
        }

        this.setState('disconnected')
        this.outboundQueue = []
    }

    /**
     * Get queue statistics
     */
    getQueueStats() {
        return {
            queued: this.outboundQueue.length,
            maxSize: this.config.queue.maxSize
        }
    }
}
