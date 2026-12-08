# Architecture

Goal: a standalone Chrome side-panel copilot that can collaborate on **any http/https tab**, similar to Claude-in-Chrome.

## Components

1. **Side Panel (`extension/sidepanel`)**
   - Chat UI beside the active tab
   - Shows current screen preview + compact page context
   - Sends tool requests to the background worker

2. **Background Service Worker (`extension/background`)**
   - Opens/owns the side panel
   - Validates active tab is http/https
   - Captures screenshots
   - Routes tool calls to the content script

3. **Content Bridge (`extension/content/page-bridge.js`)**
   - Isolated content-script world
   - Injects page-world scripts and relays requests/responses

4. **Page API (`extension/content/injected.js`)**
   - Generic page tools (context, click, key, script reload)
   - Optional adapters for pages that expose known APIs (e.g. `window.__bot`)

## Trust boundary

- Restricted to `http/https` pages (no `chrome://`, `chrome-extension://`, etc.)
- Prefer named tools over free-form evaluation
- Do not send credentials through the chat panel

## Next milestone

Connect side-panel free-form chat to an LLM / Cursor relay that can:

1. Read screenshot + page context
2. Propose code/script changes
3. Hot-reload and re-verify with `/shot` + `/ctx`
