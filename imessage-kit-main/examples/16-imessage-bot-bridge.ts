// Type declaration for process (available in Bun/Node runtime)
declare const process: {
    env: Record<string, string | undefined>
    on: (event: string, handler: () => void | Promise<void>) => void
    exit: (code?: number) => never
}

import { IMessageSDK, type Message } from '../src'

type BotPayload = {
    eventType: string
    uiMetadata: {
        tempId: string
        clientTraceId: string
    }
    data: {
        context: Record<string, unknown>
        expertMetadata: Record<string, unknown>
        contextMetadata: Record<string, unknown>
        botMetadata: {
            conversationId: string | null
        }
        message: {
            isDraft: boolean
            lang: string
            id: string
            createdAt: number
            content: Array<{ type: 'TEXT'; value: string }>
            role: 'USER'
        }
        messageSource: string
    }
    headers: Record<string, unknown>
}

type BotResponse = Record<string, any>

const BOT_WS_URL =
    process.env.BOT_WS_URL ?? 'wss://apolloalpha.makemytrip.com/travelplex/ws/websocket'
const BOT_HEADERS_JSON = process.env.BOT_HEADERS_JSON ?? '{}'
const BOT_CONTEXT_JSON =
    process.env.BOT_CONTEXT_JSON ??
    JSON.stringify({
        lob: 'COMMONS',
        lobCategory: 'COMMONS',
        view: 'my_account_landing',
        prevPage: null,
        platform: 'pwa'
    })
const BOT_CONTEXT_METADATA_JSON =
    process.env.BOT_CONTEXT_METADATA_JSON ??
    JSON.stringify({
        pageContext: {
            lob: 'COMMONS',
            lobCategory: 'COMMONS',
            pageName: 'my_account_landing',
            prevPageName: null
        },
        searchContext: {}
    })
const BOT_LANG = process.env.BOT_LANG ?? 'en-IN'
const BOT_MESSAGE_SOURCE = process.env.BOT_MESSAGE_SOURCE ?? 'TEXT'
const BOT_RECONNECT_MS = Number(process.env.BOT_RECONNECT_MS ?? '1000')
const BOT_MAX_QUEUE = Number(process.env.BOT_MAX_QUEUE ?? '200')

const sdk = new IMessageSDK()

let ws: WebSocket | null = null
let wsOpen = false
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let reconnectAttempts = 0
let traceCounter = 0

const outboundQueue: string[] = []
const traceToChat = new Map<string, string>()
const chatToConversation = new Map<string, string>()
const conversationToChat = new Map<string, string>()

const headers = parseJsonEnv(BOT_HEADERS_JSON, {})
const context = parseJsonEnv(BOT_CONTEXT_JSON, {})
const contextMetadata = parseJsonEnv(BOT_CONTEXT_METADATA_JSON, {})

if (typeof WebSocket === 'undefined') {
    throw new Error('WebSocket is not available. Run this script with Bun.')
}

function parseJsonEnv<T>(raw: string, fallback: T): T {
    try {
        return JSON.parse(raw) as T
    } catch {
        return fallback
    }
}

function makeTraceId(now: number): string {
    traceCounter += 1
    return `${now}-${traceCounter}`
}

function queueOrSend(payload: BotPayload) {
    const json = JSON.stringify(payload)
    if (wsOpen && ws) {
        ws.send(json)
        return
    }
    outboundQueue.push(json)
    if (outboundQueue.length > BOT_MAX_QUEUE) {
        outboundQueue.shift()
    }
}

function flushQueue() {
    if (!wsOpen || !ws) return
    while (outboundQueue.length > 0) {
        const next = outboundQueue.shift()
        if (next) ws.send(next)
    }
}

function connectWebSocket() {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
    }

    ws = new WebSocket(BOT_WS_URL)

    ws.addEventListener('open', () => {
        wsOpen = true
        reconnectAttempts = 0
        flushQueue()
        console.log('[ws] connected')
    })

    ws.addEventListener('message', async (event) => {
        const payload = safeJsonParse(event.data)
        if (!payload) return
        await handleBotMessage(payload)
    })

    ws.addEventListener('close', () => {
        wsOpen = false
        scheduleReconnect()
        console.log('[ws] closed')
    })

    ws.addEventListener('error', (err) => {
        console.log('[ws] error', err)
    })
}

function scheduleReconnect() {
    if (reconnectTimer) return
    reconnectAttempts += 1
    const delay = Math.min(30000, BOT_RECONNECT_MS * reconnectAttempts)
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null
        connectWebSocket()
    }, delay)
}

function safeJsonParse(raw: unknown): BotResponse | null {
    try {
        if (typeof raw === 'string') return JSON.parse(raw)
        if (raw instanceof ArrayBuffer) {
            const text = new TextDecoder().decode(raw)
            return JSON.parse(text)
        }
        return null
    } catch {
        return null
    }
}

function buildBotPayload(msg: Message): BotPayload | null {
    if (!msg.text || msg.text.trim().length === 0) return null
    if (msg.isReaction) return null

    const now = Date.now()
    const tempId = String(now)
    const traceId = makeTraceId(now)
    traceToChat.set(traceId, msg.chatId)

    const conversationId = chatToConversation.get(msg.chatId) ?? null

    return {
        eventType: 'NEW_CHAT',
        uiMetadata: {
            tempId,
            clientTraceId: traceId
        },
        data: {
            context,
            expertMetadata: {},
            contextMetadata,
            botMetadata: {
                conversationId
            },
            message: {
                isDraft: true,
                lang: BOT_LANG,
                id: tempId,
                createdAt: now,
                content: [{ type: 'TEXT', value: msg.text }],
                role: 'USER'
            },
            messageSource: BOT_MESSAGE_SOURCE
        },
        headers: {
            ...headers,
            uuid: (headers as { uuid?: string }).uuid ?? msg.chatId
        }
    }
}

function extractText(payload: BotResponse): string | null {
    const content = payload?.data?.message?.content
    if (Array.isArray(content)) {
        const texts = content
            .filter((item) => item?.type === 'TEXT' && typeof item.value === 'string')
            .map((item) => item.value.trim())
            .filter(Boolean)
        if (texts.length > 0) return texts.join('\n')
    }

    const text =
        payload?.data?.message?.text ??
        payload?.text ??
        payload?.data?.text ??
        payload?.data?.message?.contentText

    if (typeof text === 'string' && text.trim().length > 0) {
        return text.trim()
    }

    return null
}

function updateConversationMaps(payload: BotResponse, chatId: string | null) {
    if (!chatId) return
    const conversationId =
        payload?.data?.botMetadata?.conversationId ?? payload?.data?.conversationId ?? null
    if (!conversationId || typeof conversationId !== 'string') return
    chatToConversation.set(chatId, conversationId)
    conversationToChat.set(conversationId, chatId)
}

function resolveChatId(payload: BotResponse): string | null {
    const traceId = payload?.uiMetadata?.clientTraceId
    if (traceId && traceToChat.has(traceId)) return traceToChat.get(traceId) ?? null

    const headerUuid = payload?.headers?.uuid
    if (typeof headerUuid === 'string' && headerUuid.trim().length > 0) {
        return headerUuid
    }

    const conversationId =
        payload?.data?.botMetadata?.conversationId ?? payload?.data?.conversationId ?? null
    if (conversationId && conversationToChat.has(conversationId)) {
        return conversationToChat.get(conversationId) ?? null
    }

    return null
}

async function handleBotMessage(payload: BotResponse) {
    const chatId = resolveChatId(payload)
    updateConversationMaps(payload, chatId)
    const text = extractText(payload)
    if (!chatId || !text) return

    await sdk.send(chatId, text)
    console.log(`[bot->imessage] ${chatId}: ${text}`)
}

await sdk.startWatching({
    onMessage: async (msg) => {
        const payload = buildBotPayload(msg)
        if (!payload) return
        queueOrSend(payload)
        console.log(`[imessage->bot] ${msg.chatId}: ${msg.text}`)
    },
    onError: (error) => {
        console.log('[watcher] error', error)
    }
})

connectWebSocket()

process.on('SIGINT', async () => {
    console.log('Shutting down...')
    await sdk.stopWatching()
    await sdk.close()
    if (ws) ws.close()
    process.exit(0)
})
