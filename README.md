# HeyWhatsApp

A Chrome browser extension for controlling WhatsApp Web by voice.

Say **"Hey WhatsApp"** to activate, then speak commands like:
- "Send a message to **John** saying **I'll be there in 5**"
- "Read my messages"
- "Read last message from **Sarah**"

## Features

- **Wake word detection** — "Hey WhatsApp" activates voice command mode (uses Web Speech API, zero API cost)
- **Speech-to-text** — Commands transcribed via Smallest.ai Pulse (real-time WebSocket STT)
- **Text-to-speech** — Responses and incoming messages read aloud via Smallest.ai Lightning v3.1 (SSE streaming)
- **WhatsApp DOM automation** — Searches contacts, types messages, clicks send, detects new incoming messages
- **New message alerts** — MutationObserver detects unread messages in the chat list and reads them aloud

## Architecture

Chrome Manifest V3 extension with four execution contexts:

| Component | Purpose |
|-----------|---------|
| **Service Worker** | Orchestration, command parsing, message routing |
| **Offscreen Document** | Mic capture, wake word detection, Pulse STT, Lightning TTS playback |
| **Content Script** | WhatsApp Web DOM automation, message observation |
| **Popup** | Settings (enable/disable, auto-read toggle) |

## Setup

```bash
npm install
npm run build
```

Then in Chrome:
1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `dist/` folder
4. Open https://web.whatsapp.com
5. Grant microphone permission when prompted
6. Say "Hey WhatsApp" to start

## Development

```bash
npm run dev   # watch mode with auto-rebuild
```

## Voice Commands

| Command | Action |
|---------|--------|
| "Send a message to [name] saying [text]" | Searches contact, types and sends message |
| "Tell [name] that [text]" | Same as above |
| "Read my messages" | Reads recent visible messages aloud |
| "Read last message from [name]" | Opens contact chat and reads recent messages |

## Tech Stack

- **TTS**: Smallest.ai Lightning v3.1 (SSE streaming, voice: sandra)
- **STT**: Smallest.ai Pulse (WebSocket real-time transcription)
- **Wake word**: Chrome Web Speech API (free, always-on)
- **Build**: TypeScript + Webpack
- **Extension**: Chrome Manifest V3
