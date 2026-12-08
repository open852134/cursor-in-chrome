export const Tools = Object.freeze({
  PING: 'ping',
  GET_CONTEXT: 'get_context',
  SCREENSHOT: 'screenshot',
  CLICK_AT: 'click_at',
  PRESS_KEY: 'press_key',
  RELOAD_SCRIPT: 'reload_script',
  EVAL_HELPER: 'eval_helper',
  // Optional site adapters (available when page exposes matching APIs)
  SITE_STATUS: 'site_status',
  SITE_START: 'site_start',
  SITE_STOP: 'site_stop',
  SITE_GET_CFG: 'site_get_cfg',
  SITE_SET_CFG: 'site_set_cfg',
});

export const isAllowedTabUrl = (url = '') => {
  if (!url) return false;
  if (url.startsWith('http://') || url.startsWith('https://')) return true;
  return false;
};

export const ok = (data = null) => ({ ok: true, data });
export const fail = (error, details = null) => ({ ok: false, error, details });
