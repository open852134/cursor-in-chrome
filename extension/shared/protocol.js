export const ALLOWED_ORIGIN_PREFIX = 'https://play.alfheimsakray.duckdns.org/';

export const Tools = Object.freeze({
  PING: 'ping',
  GET_CONTEXT: 'get_context',
  SCREENSHOT: 'screenshot',
  BOT_STATUS: 'bot_status',
  BOT_START: 'bot_start',
  BOT_STOP: 'bot_stop',
  BOT_GET_CFG: 'bot_get_cfg',
  BOT_SET_CFG: 'bot_set_cfg',
  CLICK_CANVAS: 'click_canvas',
  PRESS_KEY: 'press_key',
  RELOAD_USERSCRIPT: 'reload_userscript',
  EVAL_HELPER: 'eval_helper',
});

export const isAllowedTabUrl = (url = '') => url.startsWith(ALLOWED_ORIGIN_PREFIX);

export const ok = (data = null) => ({ ok: true, data });
export const fail = (error, details = null) => ({ ok: false, error, details });
