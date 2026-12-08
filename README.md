# Cursor in Chrome

A standalone Chrome Extension for **Claude-in-Chrome style** collaboration:

- Keep your real browser tab on the left
- Open a copilot side panel on the right
- Capture current screen, inspect page context, and run actions

This package is **site-agnostic**. It is not tied to any specific game or website.

Companion userscript (optional, for one of your projects):  
[`open852134/ro-alfheimsakray`](https://github.com/open852134/ro-alfheimsakray)

## Install (Load Unpacked)

1. Clone this repo to your machine
2. Open Chrome → `chrome://extensions`
3. Enable **Developer mode**
4. **Load unpacked** → select the `extension/` folder
5. Open any `http/https` webpage
6. Click the extension icon to open the side panel

## Core commands

- `/ctx` — page context summary
- `/shot` — capture current screen
- `/click x y` — click at viewport coordinates
- `/key F1` — dispatch a key event
- `/reload <url>` — inject a script from URL
- `/help`

## Optional site adapter

If a page exposes `window.__bot` (for example your userscript), these work too:

- `/site status`
- `/site start`
- `/site stop`
- `/site cfg`
- `/site cfg key=value`

## Architecture

```
extension/
  manifest.json
  sidepanel/          # chat + current screen panel
  background/         # router + screenshot
  content/            # page bridge + injected page API
  shared/             # tool protocol
```

## Roadmap

1. ✅ Generic side panel + page tools for any http/https tab
2. ⬜ Connect chat to LLM / Cursor relay
3. ⬜ Safer permission prompts / per-site allowlist UI
4. ⬜ Action confirmation for sensitive operations

## Security notes

- Works on `http://*/*` and `https://*/*` only
- Prefer named tools over free-form page JS
- Do not paste account passwords into the side panel
