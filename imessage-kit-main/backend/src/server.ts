/**
 * Optional HTTP server for health checks and metrics
 */

import type { BridgeService } from './bridge-service'

/**
 * Simple HTTP server for health and status
 */
export class HealthServer {
    private server: { close: () => void } | null = null
    private port: number
    private bridge: BridgeService

    constructor(port: number, bridge: BridgeService) {
        this.port = port
        this.bridge = bridge
    }

    /**
     * Start the health server
     */
    async start(): Promise<void> {
        // @ts-ignore - Bun is available at runtime
        if (typeof Bun === 'undefined') {
            console.warn('[server] Bun not available, skipping HTTP server')
            return
        }

        try {
            // @ts-ignore - Bun.serve is available at runtime
            this.server = Bun.serve({
                port: this.port,
                fetch: async (req: Request) => {
                    const url = new URL(req.url)

                    if (url.pathname === '/health') {
                        const status = this.bridge.getStatus()
                        return new Response(JSON.stringify({ status: 'ok', ...status }), {
                            headers: { 'Content-Type': 'application/json' }
                        })
                    }

                    if (url.pathname === '/status') {
                        const status = this.bridge.getStatus()
                        const state = this.bridge.getStateManager()
                        return new Response(
                            JSON.stringify({
                                ...status,
                                mappings: state.getStats()
                            }),
                            {
                                headers: { 'Content-Type': 'application/json' }
                            }
                        )
                    }

                    if (url.pathname === '/') {
                        return new Response(
                            JSON.stringify({
                                service: 'iMessage Bot Bridge',
                                endpoints: {
                                    '/health': 'Health check',
                                    '/status': 'Detailed status'
                                }
                            }),
                            {
                                headers: { 'Content-Type': 'application/json' }
                            }
                        )
                    }

                    return new Response('Not Found', { status: 404 })
                }
            })

            console.log(`[server] Health server started on http://localhost:${this.port}`)
        } catch (error) {
            console.error('[server] Failed to start HTTP server:', error)
        }
    }

    /**
     * Stop the health server
     */
    stop(): void {
        if (this.server) {
            this.server.close()
            this.server = null
            console.log('[server] Health server stopped')
        }
    }
}
