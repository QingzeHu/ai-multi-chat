# AI Multi Chat

A Chrome extension that lets you chat with multiple AI assistants simultaneously in a single tab. Each AI is displayed in a mobile-sized column, and you can send the same question to all of them at once.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=googlechrome) ![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)

## Features

- **Single-tab multi-AI view** — ChatGPT, Claude, Gemini, and Grok displayed side by side as mobile-sized iframes
- **Unified input bar** — Type once, send to all AIs simultaneously
- **Mobile emulation** — Spoofs iPhone User-Agent so each AI renders its mobile UI
- **Drag & drop reorder** — Drag the header bar of any card to rearrange the layout
- **Reload per card** — Refresh individual AI panels without reloading the whole page
- **Live status indicators** — Green dot shows when each AI has finished loading

## How It Works

The extension uses `declarativeNetRequest` to:
1. Override `User-Agent` to an iPhone string → AI sites serve mobile layouts
2. Remove `X-Frame-Options` and `Content-Security-Policy` response headers → allows embedding in iframes

When you send a message, `chrome.scripting.executeScript` injects text into each AI's input field and triggers submit.

## Installation

1. Clone this repo:
   ```bash
   git clone https://github.com/QingzeHu/ai-multi-chat.git
   ```
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top right toggle)
4. Click **Load unpacked** and select the `ai-multi-chat` folder
5. Click the extension icon in the toolbar to open the dashboard

## Usage

1. Click the extension icon → opens the dashboard tab
2. Log into each AI service if needed (click within the iframe)
3. Type your question in the bottom input bar
4. Press `Ctrl+Enter` (or `Cmd+Enter` on Mac) or click the send button
5. All AIs receive and respond to the same question simultaneously
6. Drag card headers to reorder the layout to your preference

## Supported AI Services

| Service | Status | Notes |
|---------|--------|-------|
| ChatGPT | ✅ | chatgpt.com |
| Claude | ✅ | claude.ai |
| Gemini | ✅ | gemini.google.com |
| Grok | ✅ | grok.com |

> **Note:** Some AI services with aggressive Cloudflare protection (e.g., DeepSeek) cannot be embedded in iframes and are not supported.

## Project Structure

```
ai-multi-chat/
├── manifest.json      # Extension config (Manifest V3)
├── background.js      # Opens dashboard tab on icon click
├── dashboard.html     # Main page layout & styles
├── dashboard.js       # Frame management, drag & drop, message injection
├── content.js         # Reserved for future use
├── rules.json         # Header modification rules (UA + iframe unblocking)
└── icons/             # Extension icons
```

## Privacy

This extension:
- Does **not** collect, store, or transmit any user data
- Does **not** access your AI account credentials
- Runs entirely locally in your browser
- Contains no analytics, tracking, or third-party code

## License

MIT
