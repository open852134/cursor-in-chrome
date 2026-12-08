(() => {
  if (window.__cursorInChromePage) return;

  const largestCanvas = () =>
    [...document.querySelectorAll('canvas')].sort(
      (a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight,
    )[0];

  const getSiteBot = () => window.__bot || null;

  const helpers = {
    ping: () => ({ t: Date.now(), href: location.href, title: document.title }),

    get_context: () => {
      const bot = getSiteBot();
      const cv = largestCanvas();
      const textSample = (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 800);
      return {
        href: location.href,
        title: document.title,
        readyState: document.readyState,
        textSample,
        hasCanvas: !!cv,
        canvas: cv
          ? {
              width: cv.clientWidth,
              height: cv.clientHeight,
            }
          : null,
        adapters: {
          bot: !!bot,
          botRunning: !!(bot && bot.timer),
        },
      };
    },

    click_at: ({ x, y }) => {
      const clientX = Number(x);
      const clientY = Number(y);
      if (Number.isNaN(clientX) || Number.isNaN(clientY)) {
        return { error: 'x and y must be numbers' };
      }

      const target =
        document.elementFromPoint(clientX, clientY) ||
        largestCanvas() ||
        document.body;

      if (!target) return { error: 'no click target' };

      const base = {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        button: 0,
        buttons: 1,
        view: window,
      };
      target.dispatchEvent(new MouseEvent('mousemove', base));
      target.dispatchEvent(new MouseEvent('mousedown', base));
      target.dispatchEvent(new MouseEvent('mouseup', { ...base, buttons: 0 }));
      target.dispatchEvent(new MouseEvent('click', { ...base, buttons: 0 }));

      return {
        x: clientX,
        y: clientY,
        target: `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}`,
      };
    },

    press_key: ({ key }) => {
      if (!key) return { error: 'key required' };
      const keyCode = /^F\d+$/.test(key)
        ? 111 + Number(key.slice(1))
        : key === 'Insert'
          ? 45
          : key.charCodeAt(0);
      const make = (type) => {
        const ev = new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true });
        Object.defineProperty(ev, 'keyCode', { get: () => keyCode });
        Object.defineProperty(ev, 'which', { get: () => keyCode });
        return ev;
      };
      const target = document.activeElement || document.body;
      target.dispatchEvent(make('keydown'));
      setTimeout(() => target.dispatchEvent(make('keyup')), 80);
      return { key };
    },

    reload_script: async ({ source, url }) => {
      const old = document.getElementById('__cursor_in_chrome_script');
      if (old) old.remove();

      let code = source || '';
      if (!code && url) {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return { error: `fetch failed: ${res.status}` };
        code = await res.text();
      }
      if (!code) return { error: 'source or url required' };

      const cleaned = code.replace(/\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==/, '');
      const el = document.createElement('script');
      el.id = '__cursor_in_chrome_script';
      el.textContent = cleaned;
      document.documentElement.appendChild(el);
      return {
        injected: true,
        bytes: cleaned.length,
      };
    },

    eval_helper: ({ name }) => {
      const allow = new Set(['location', 'title', 'userAgent', 'selection', 'botKeys']);
      if (!allow.has(name)) return { error: `helper not allowed: ${name}` };
      if (name === 'location') return { href: location.href };
      if (name === 'title') return { title: document.title };
      if (name === 'userAgent') return { userAgent: navigator.userAgent };
      if (name === 'selection') return { selection: String(window.getSelection() || '') };
      if (name === 'botKeys') return { keys: window.__bot ? Object.keys(window.__bot) : [] };
      return { error: 'unreachable' };
    },

    // ---- optional site adapter for pages that expose window.__bot ----
    site_status: () => {
      const bot = getSiteBot();
      if (!bot) return { available: false };
      try {
        return {
          available: true,
          status: typeof bot.status === 'function' ? bot.status() : { present: true },
        };
      } catch (error) {
        return { available: true, error: String(error) };
      }
    },

    site_start: () => {
      const bot = getSiteBot();
      if (!bot?.start) return { available: false };
      return { available: true, result: bot.start() };
    },

    site_stop: () => {
      const bot = getSiteBot();
      if (!bot?.stop) return { available: false };
      return { available: true, result: bot.stop() };
    },

    site_get_cfg: () => {
      const bot = getSiteBot();
      if (!bot?.cfg) return { available: false };
      return { available: true, cfg: { ...bot.cfg } };
    },

    site_set_cfg: ({ key, value }) => {
      const bot = getSiteBot();
      if (!bot?.cfg) return { available: false };
      if (!key || !(key in bot.cfg)) return { available: true, error: `unknown cfg key: ${key}` };
      bot.cfg[key] = value;
      return { available: true, key, value, cfg: bot.cfg[key] };
    },
  };

  window.__cursorInChromePage = {
    async handle(tool, params = {}) {
      const fn = helpers[tool];
      if (!fn) throw new Error(`unknown page tool: ${tool}`);
      return await fn(params);
    },
  };

  // Backward-compatible alias while migrating from earlier MVP builds.
  window.__roCopilotPage = window.__cursorInChromePage;
  window.dispatchEvent(new CustomEvent('cursor-in-chrome-ready'));
})();
