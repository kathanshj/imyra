/**
 * Main entry point for the iMessage Bot Bridge
 */

import { loadConfig, validateConfig } from './config'
import { BridgeService } from './bridge-service'
import { HealthServer } from './server'

/**
 * Main application
 */
async function main() {
    console.log('='.repeat(60))
    console.log('iMessage Bot Bridge')
    console.log('='.repeat(60))

    // Load and validate configuration
    const config = loadConfig()
    try {
        validateConfig(config)
    } catch (error) {
        console.error('Configuration error:', error)
        process.exit(1)
    }

    // Create bridge service
    const bridge = new BridgeService(config)

    // Create health server if enabled
    let healthServer: HealthServer | null = null
    if (config.server?.enabled) {
        healthServer = new HealthServer(config.server.port, bridge)
        await healthServer.start()
    }

    // Start bridge
    await bridge.start()

    // Graceful shutdown
    const shutdown = async () => {
        console.log('\n[main] Shutting down...')
        await bridge.stop()
        if (healthServer) {
            healthServer.stop()
        }
        process.exit(0)
    }

    process.on('SIGINT', shutdown)
    process.on('SIGTERM', shutdown)

    // Keep process alive
    console.log('[main] Bridge is running. Press Ctrl+C to stop.')
}

// Run if this is the main module
if (import.meta.main) {
    main().catch((error) => {
        console.error('[main] Fatal error:', error)
        process.exit(1)
    })
}

export { loadConfig, validateConfig } from './config'
export { BridgeService } from './bridge-service'
export { WebSocketClient } from './websocket-client'
export { MessageMapper } from './message-mapper'
export { StateManager } from './state-manager'
export { HealthServer } from './server'
export type * from './types'
