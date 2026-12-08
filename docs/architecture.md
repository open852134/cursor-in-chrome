# Architecture

Goal: recreate a Claude-in-Chrome style loop for Alfheim Sakray script iteration.

## Components

1. **Side Panel (`extension/sidepanel`)**
   - Chat UI beside the game tab
   - Shows current screen preview + compact page context
   - Sends tool requests to the background worker

2. **Background Service Worker (`extension/background`)**
   - Opens/owns the side panel
   - Validates active tab origin
   - Captures screenshots
   - Routes tool calls to the content script

3. **Content Bridge (`extension/content/page-bridge.js`)**
   - Lives in the isolated content-script world
   - Injects page-world scripts and relays requests/responses

4. **Page API (`extension/content/injected.js`)**
   - Runs in the page JS world
   - Talks to `window.__bot`, canvas, and DOM helpers

## Trust boundary

- Only `https://play.alfheimsakray.duckdns.org/*` is allowlisted
- Prefer named tools over free-form page evaluation
- Do not send account credentials through the chat panel

## Next milestone

Connect side-panel free-form chat to an LLM / Cursor relay that can:

1. Read screenshot + `__bot.status()`
2. Propose userscript patches
3. Hot-reload script into the page
4. Re-run `/status` + `/shot` to verify
