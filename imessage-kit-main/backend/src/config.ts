/**
 * Configuration management for the iMessage Bot Bridge
 */

import type { BridgeConfig } from './types'

/**
 * Parse JSON from environment variable with fallback
 */
function parseJsonEnv<T>(raw: string | undefined, fallback: T): T {
    if (!raw) return fallback
    try {
        return JSON.parse(raw) as T
    } catch (error) {
        console.warn(`Failed to parse JSON env var, using fallback:`, error)
        return fallback
    }
}

/**
 * Get configuration from environment variables
 */
export function loadConfig(): BridgeConfig {
    const botHeaders = parseJsonEnv(process.env.BOT_HEADERS_JSON, {
        requestId: `req-${Date.now()}`,
        sessionId: `session-${Date.now()}`,
        journeyId: `journey-${Date.now()}`,
        org: 'MMT',
        auth: process.env.BOT_AUTH_TOKEN || '',
        profileType: 'PERSONAL',
        deviceId: `device-${Date.now()}`,
        deviceType: 'pwa',
        platform: 'pwa',
        os: 'Mac OS',
        osVersion: process.platform === 'darwin' ? '10.15.7' : 'Unknown',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
        lang: 'en',
        uiVersion: 'travelplex_newUI',
        travelplexPage: 'chat:home_page|travelplex',
        test: 'travelplex',
        trafficSource: 'myra',
        selectedSttLanguage: 'en-IN',
        supportedNodes: JSON.stringify({ multiLanguageSupported: true })
    })

    const botContext = parseJsonEnv(process.env.BOT_CONTEXT_JSON, {
        lob: 'COMMONS',
        lobCategory: 'COMMONS',
        view: 'my_account_landing',
        prevPage: null,
        platform: 'pwa'
    })

    const botContextMetadata = parseJsonEnv(process.env.BOT_CONTEXT_METADATA_JSON, {
        pageContext: {
            lob: 'COMMONS',
            lobCategory: 'COMMONS',
            pageName: 'my_account_landing',
            prevPageName: null
        },
        searchContext: {}
    })

    return {
        bot: {
            wsUrl: process.env.BOT_WS_URL || 'wss://apolloalpha.makemytrip.com/travelplex/ws/websocket',
            headers: botHeaders,
            context: botContext,
            contextMetadata: botContextMetadata,
            lang: process.env.BOT_LANG || 'en-IN',
            messageSource: process.env.BOT_MESSAGE_SOURCE || 'TEXT'
        },
        reconnect: {
            baseDelayMs: Number(process.env.BOT_RECONNECT_MS || '1000'),
            maxDelayMs: Number(process.env.BOT_MAX_RECONNECT_MS || '30000')
        },
        queue: {
            maxSize: Number(process.env.BOT_MAX_QUEUE || '200')
        },
        server: {
            port: Number(process.env.SERVER_PORT || '3001'), // Changed default to 3001 to avoid conflicts
            enabled: process.env.SERVER_ENABLED !== 'false'
        },
        logging: {
            level: (process.env.LOG_LEVEL || 'info') as 'debug' | 'info' | 'warn' | 'error',
            redactSensitive: process.env.LOG_REDACT_SENSITIVE !== 'false'
        }
    }
}

/**
 * Validate configuration
 */
export function validateConfig(config: BridgeConfig): void {
    if (!config.bot.wsUrl) {
        throw new Error('BOT_WS_URL is required')
    }

    if (!config.bot.wsUrl.startsWith('ws://') && !config.bot.wsUrl.startsWith('wss://')) {
        throw new Error('BOT_WS_URL must start with ws:// or wss://')
    }

    if (config.bot.headers.auth && typeof config.bot.headers.auth === 'string' && config.bot.headers.auth.length === 0) {
        console.warn('BOT_HEADERS_JSON.auth is empty. Bot may reject requests.')
    }
}
