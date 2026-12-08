import { Tools } from '../shared/protocol.js';

const chatEl = document.getElementById('chat');
const formEl = document.getElementById('chatForm');
const inputEl = document.getElementById('input');
const tabMetaEl = document.getElementById('tabMeta');
const contextTextEl = document.getElementById('contextText');
const shotPreviewEl = document.getElementById('shotPreview');
const refreshCtxBtn = document.getElementById('refreshCtxBtn');

const state = {
  tab: null,
};

const addBubble = (role, text) => {
  const el = document.createElement('div');
  el.className = `bubble ${role}`;
  el.textContent = text;
  chatEl.appendChild(el);
  chatEl.scrollTop = chatEl.scrollHeight;
  return el;
};

const bg = (type, payload = {}) =>
  chrome.runtime.sendMessage({
    source: 'cursor-in-chrome-sidepanel',
    type,
    ...payload,
  });

const runTool = async (tool, params = {}) => {
  const res = await bg('RUN_TOOL', {
    tabId: state.tab?.id,
    tool,
    params,
  });
  if (!res?.ok) throw new Error(res?.error || 'tool failed');
  return res.data;
};

const refreshTabMeta = async () => {
  const res = await bg('GET_ACTIVE_TAB');
  if (!res?.ok) {
    tabMetaEl.textContent = `Tab error: ${res?.error || 'unknown'}`;
    return null;
  }
  state.tab = res.data;
  if (!state.tab) {
    tabMetaEl.textContent = 'No active tab';
    return null;
  }
  tabMetaEl.textContent = state.tab.allowed
    ? `${state.tab.title || '(no title)'} — ${state.tab.url}`
    : `Unsupported tab: ${state.tab.url || '(empty)'} (http/https only)`;
  return state.tab;
};

const refreshContext = async () => {
  await refreshTabMeta();
  if (!state.tab?.allowed) {
    contextTextEl.textContent = 'Open any http/https page to capture context.';
    shotPreviewEl.hidden = true;
    return;
  }

  try {
    const [ctx, shot] = await Promise.all([
      runTool(Tools.GET_CONTEXT),
      runTool(Tools.SCREENSHOT),
    ]);
    contextTextEl.textContent = JSON.stringify(ctx, null, 2);
    if (shot?.dataUrl) {
      shotPreviewEl.src = shot.dataUrl;
      shotPreviewEl.hidden = false;
    }
  } catch (error) {
    contextTextEl.textContent = `Context failed: ${error.message}`;
  }
};

const helpText = `Available commands:
/help
/ctx
/shot
/click x y
/key F1
/reload <script-url>
/site status
/site start
/site stop
/site cfg
/site cfg key=value

Core tools work on any http/https tab.
/site * is an optional adapter for pages that expose window.__bot.`;

const parseCfgAssignment = (text) => {
  const m = text.match(/^(\w+)\s*=\s*(.+)$/);
  if (!m) return null;
  const key = m[1];
  let raw = m[2].trim();
  let value = raw;
  if (raw === 'true') value = true;
  else if (raw === 'false') value = false;
  else if (raw === 'null') value = null;
  else if (!Number.isNaN(Number(raw)) && raw !== '') value = Number(raw);
  else if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    value = raw.slice(1, -1);
  }
  return { key, value };
};

const handleCommand = async (line) => {
  const [cmd, ...rest] = line.slice(1).trim().split(/\s+/);
  const arg = rest.join(' ').trim();

  switch (cmd) {
    case 'help':
      return helpText;
    case 'ctx':
      return JSON.stringify(await runTool(Tools.GET_CONTEXT), null, 2);
    case 'shot': {
      const shot = await runTool(Tools.SCREENSHOT);
      if (shot?.dataUrl) {
        shotPreviewEl.src = shot.dataUrl;
        shotPreviewEl.hidden = false;
      }
      return 'Captured current screen.';
    }
    case 'click': {
      const [x, y] = arg.split(/\s+/).map(Number);
      if (Number.isNaN(x) || Number.isNaN(y)) return 'Usage: /click x y';
      return JSON.stringify(await runTool(Tools.CLICK_AT, { x, y }), null, 2);
    }
    case 'key': {
      if (!arg) return 'Usage: /key F1';
      return JSON.stringify(await runTool(Tools.PRESS_KEY, { key: arg }), null, 2);
    }
    case 'reload': {
      if (!arg) return 'Usage: /reload <script-url>';
      return JSON.stringify(await runTool(Tools.RELOAD_SCRIPT, { url: arg }), null, 2);
    }
    case 'site': {
      const [sub, ...subRest] = arg.split(/\s+/);
      const subArg = subRest.join(' ').trim();
      if (sub === 'status') return JSON.stringify(await runTool(Tools.SITE_STATUS), null, 2);
      if (sub === 'start') return JSON.stringify(await runTool(Tools.SITE_START), null, 2);
      if (sub === 'stop') return JSON.stringify(await runTool(Tools.SITE_STOP), null, 2);
      if (sub === 'cfg') {
        if (!subArg) return JSON.stringify(await runTool(Tools.SITE_GET_CFG), null, 2);
        const parsed = parseCfgAssignment(subArg);
        if (!parsed) return 'Usage: /site cfg key=value';
        return JSON.stringify(await runTool(Tools.SITE_SET_CFG, parsed), null, 2);
      }
      return 'Usage: /site status|start|stop|cfg';
    }
    // Backward-compatible aliases from earlier MVP.
    case 'status':
      return JSON.stringify(await runTool(Tools.SITE_STATUS), null, 2);
    case 'start':
      return JSON.stringify(await runTool(Tools.SITE_START), null, 2);
    case 'stop':
      return JSON.stringify(await runTool(Tools.SITE_STOP), null, 2);
    default:
      return `Unknown command: /${cmd}\n\n${helpText}`;
  }
};

const handleSubmit = async (text) => {
  const trimmed = text.trim();
  if (!trimmed) return;
  addBubble('user', trimmed);

  try {
    await refreshTabMeta();
    if (!state.tab?.allowed && trimmed.startsWith('/')) {
      addBubble('assistant', 'Active tab is not http/https. Switch to a normal webpage first.');
      return;
    }

    if (trimmed.startsWith('/')) {
      const out = await handleCommand(trimmed);
      addBubble('assistant', out);
      return;
    }

    addBubble(
      'assistant',
      'Got it. This MVP currently executes /commands against the active tab.\n' +
        'Next milestone: connect free-form chat to an LLM/Cursor relay.\n\n' +
        'Try /ctx or /shot.',
    );
  } catch (error) {
    addBubble('assistant', `Error: ${error.message}`);
  }
};

formEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = inputEl.value;
  inputEl.value = '';
  await handleSubmit(text);
});

inputEl.addEventListener('keydown', async (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    formEl.requestSubmit();
  }
});

refreshCtxBtn.addEventListener('click', async () => {
  addBubble('system', 'Refreshing current screen context…');
  await refreshContext();
});

addBubble(
  'system',
  'Cursor in Chrome MVP ready.\nOpen any http/https tab, then use /ctx /shot /help.',
);
refreshContext();
