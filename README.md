# Cursor in Chrome (RO Copilot)

Chrome Extension MVP that aims for a **Claude-in-Chrome style** workflow:

- Game page on the left (your real logged-in tab)
- Copilot side panel on the right
- Shared page context + direct browser actions for iterating the auto-hunt script

Repo: [`open852134/cursor-in-chrome`](https://github.com/open852134/cursor-in-chrome)

> Companion userscript repo:  
> [`open852134/ro-alfheimsakray`](https://github.com/open852134/ro-alfheimsakray).

## What this MVP can do

- Open a side panel chat next to the game tab
- Capture **current screen** (screenshot + compact page context)
- Run page tools:
  - `__bot.status()` / `start` / `stop`
  - read config / set one config key
  - evaluate safe page JS helpers
  - click coordinates on the game canvas
- Hot-reload a userscript URL into the page (for fast iteration)

## Install (Load Unpacked)

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select the `extension/` folder in this repo
4. Open the game tab: `https://play.alfheimsakray.duckdns.org/dist/Web/index.html`
5. Click the extension icon → **Open side panel**
6. Pin the side panel so it stays beside the game

## Suggested workflow

1. Log into the game in your normal Chrome profile
2. Keep Tampermonkey userscript running (or inject via Copilot reload)
3. In side panel:
   - `/status` → inspect bot state
   - `/shot` → capture current screen
   - `/start` / `/stop` → control bot
   - `/cfg kiteDist=5` → tweak one setting
4. Paste observations back into chat and iterate the script in the userscript repo

## Architecture

```
extension/
  manifest.json
  sidepanel/          # Claude-like chat UI
  background/         # message router + screenshot + tab tools
  content/            # injected into the game page
  shared/             # request/response protocol
```

Message flow:

`Side Panel` → `Background SW` → `Content Script` → game page (`window.__bot`, DOM, canvas)

## Roadmap toward full Claude-like loop

1. ✅ Side panel + page tools + screenshot context
2. ⬜ Local relay that forwards chat/tools to Cursor Agent / LLM API
3. ⬜ Auto apply patched userscript from GitHub and re-test
4. ⬜ Action confirmations + stricter domain allowlist hardening

## Security notes

- Host permission is limited to the Alfheim game origin by default
- Page eval is intentionally narrow; prefer named tools over free-form JS
- Do not put account passwords into the side panel chat
