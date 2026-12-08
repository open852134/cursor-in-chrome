(() => {
  if (window.__roCopilotPage) return;

  const gameCanvas = () =>
    [...document.querySelectorAll('canvas')].sort(
      (a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight,
    )[0];

  const getBot = () => window.__bot || null;

  const helpers = {
    ping: () => ({ t: Date.now(), href: location.href, title: document.title }),

    get_context: () => {
      const bot = getBot();
      const panel = document.getElementById('__bot_panel');
      const cv = gameCanvas();
      return {
        href: location.href,
        title: document.title,
        hasBot: !!bot,
        botRunning: !!(bot && bot.timer),
        panelText: panel ? panel.innerText.slice(0, 1200) : null,
        canvas: cv
          ? {
              width: cv.clientWidth,
              height: cv.clientHeight,
            }
          : null,
        shortcuts: !!document.getElementById('ShortCut'),
        chatbox: !!document.getElementById('ChatBox'),
      };
    },

    bot_status: () => {
      const bot = getBot();
      if (!bot) return { missing: true };
      try {
        return typeof bot.status === 'function' ? bot.status() : { present: true };
      } catch (error) {
        return { error: String(error) };
      }
    },

    bot_start: () => {
      const bot = getBot();
      if (!bot?.start) return { missing: true };
      return { result: bot.start() };
    },

    bot_stop: () => {
      const bot = getBot();
      if (!bot?.stop) return { missing: true };
      return { result: bot.stop() };
    },

    bot_get_cfg: () => {
      const bot = getBot();
      if (!bot?.cfg) return { missing: true };
      return { cfg: { ...bot.cfg } };
    },

    bot_set_cfg: ({ key, value }) => {
      const bot = getBot();
      if (!bot?.cfg) return { missing: true };
      if (!key || !(key in bot.cfg)) return { error: `unknown cfg key: ${key}` };
      bot.cfg[key] = value;
      return { key, value, cfg: bot.cfg[key] };
    },

    click_canvas: ({ x, y }) => {
      const cv = gameCanvas();
      if (!cv) return { error: 'canvas not found' };
      const rect = cv.getBoundingClientRect();
      const clientX = rect.left + Number(x);
      const clientY = rect.top + Number(y);
      const base = {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        button: 0,
        buttons: 1,
        view: window,
      };
      cv.dispatchEvent(new MouseEvent('mousemove', base));
      cv.dispatchEvent(new MouseEvent('mousedown', base));
      cv.dispatchEvent(new MouseEvent('mouseup', { ...base, buttons: 0 }));
      return { x: Number(x), y: Number(y) };
    },

    press_key: ({ key }) => {
      if (!key) return { error: 'key required' };
      const keyCode = /^F\d+$/.test(key) ? 111 + Number(key.slice(1)) : key === 'Insert' ? 45 : key.charCodeAt(0);
      const make = (type) => {
        const ev = new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true });
        Object.defineProperty(ev, 'keyCode', { get: () => keyCode });
        Object.defineProperty(ev, 'which', { get: () => keyCode });
        return ev;
      };
      document.body.dispatchEvent(make('keydown'));
      setTimeout(() => document.body.dispatchEvent(make('keyup')), 80);
      return { key };
    },

    reload_userscript: async ({ source, url }) => {
      const old = document.getElementById('__ro_copilot_userscript');
      if (old) old.remove();

      let code = source || '';
      if (!code && url) {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return { error: `fetch failed: ${res.status}` };
        code = await res.text();
      }
      if (!code) return { error: 'source or url required' };

      // Strip userscript headers so it can run as a normal page script.
      const cleaned = code.replace(/\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==/, '');
      const el = document.createElement('script');
      el.id = '__ro_copilot_userscript';
      el.textContent = cleaned;
      document.documentElement.appendChild(el);
      return {
        injected: true,
        bytes: cleaned.length,
        hasBot: !!window.__bot,
      };
    },

    eval_helper: ({ name }) => {
      const allow = new Set(['location', 'title', 'userAgent', 'botKeys']);
      if (!allow.has(name)) return { error: `helper not allowed: ${name}` };
      if (name === 'location') return { href: location.href };
      if (name === 'title') return { title: document.title };
      if (name === 'userAgent') return { userAgent: navigator.userAgent };
      if (name === 'botKeys') return { keys: window.__bot ? Object.keys(window.__bot) : [] };
      return { error: 'unreachable' };
    },
  };

  window.__roCopilotPage = {
    async handle(tool, params = {}) {
      const fn = helpers[tool];
      if (!fn) throw new Error(`unknown page tool: ${tool}`);
      return await fn(params);
    },
  };

  window.dispatchEvent(new CustomEvent('ro-copilot-ready'));
})();
