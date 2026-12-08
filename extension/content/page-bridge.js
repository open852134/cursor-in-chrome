(() => {
  const INJECT_FLAG = '__roCopilotBridgeInstalled';
  if (window[INJECT_FLAG]) return;
  window[INJECT_FLAG] = true;

  const injectFile = (id, src) => {
    if (document.getElementById(id)) return;
    const script = document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = false;
    (document.head || document.documentElement).appendChild(script);
  };

  const injectRelay = () => {
    if (document.getElementById('__ro_copilot_relay')) return;
    const relay = document.createElement('script');
    relay.id = '__ro_copilot_relay';
    relay.textContent = `
      (function () {
        if (window.__roCopilotRelay) return;
        window.__roCopilotRelay = true;
        window.addEventListener('ro-copilot-request', async (event) => {
          const { requestId, tool, params } = event.detail || {};
          try {
            if (!window.__roCopilotPage) throw new Error('page api missing');
            const data = await window.__roCopilotPage.handle(tool, params || {});
            window.postMessage({ source: 'ro-copilot-page', ok: true, requestId, data }, '*');
          } catch (error) {
            window.postMessage({
              source: 'ro-copilot-page',
              ok: false,
              requestId,
              error: String(error && error.message ? error.message : error),
            }, '*');
          }
        });
      })();
    `;
    (document.head || document.documentElement).appendChild(relay);
  };

  const ensurePageWorld = () => {
    injectFile('__ro_copilot_injected', chrome.runtime.getURL('content/injected.js'));
    injectRelay();
  };

  ensurePageWorld();

  const callPage = (tool, params = {}) =>
    new Promise((resolve, reject) => {
      const requestId = `req_${Date.now()}_${Math.random().toString(16).slice(2)}`;
      let settled = false;

      const cleanup = () => {
        window.removeEventListener('message', onMessage);
      };

      const onMessage = (event) => {
        if (event.source !== window) return;
        const data = event.data;
        if (!data || data.source !== 'ro-copilot-page' || data.requestId !== requestId) return;
        if (settled) return;
        settled = true;
        cleanup();
        if (data.ok) resolve(data.data);
        else reject(new Error(data.error || 'page tool failed'));
      };

      window.addEventListener('message', onMessage);
      ensurePageWorld();

      const tryDispatch = (attempt) => {
        window.dispatchEvent(
          new CustomEvent('ro-copilot-request', {
            detail: { requestId, tool, params },
          }),
        );
        if (attempt < 8) {
          setTimeout(() => {
            if (!settled) tryDispatch(attempt + 1);
          }, 100);
        }
      };

      tryDispatch(0);

      setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(`timeout waiting for page tool: ${tool}`));
      }, 8000);
    });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'RO_COPILOT_TOOL') return undefined;

    (async () => {
      try {
        const data = await callPage(message.tool, message.params || {});
        sendResponse({ ok: true, data });
      } catch (error) {
        sendResponse({
          ok: false,
          error: String(error && error.message ? error.message : error),
        });
      }
    })();

    return true;
  });
})();
