import { Tools, fail, isAllowedTabUrl, ok } from '../shared/protocol.js';

const openSidePanelForTab = async (tabId) => {
  await chrome.sidePanel.setOptions({
    tabId,
    path: 'sidepanel/index.html',
    enabled: true,
  });
  await chrome.sidePanel.open({ tabId });
};

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (tab?.id != null) await openSidePanelForTab(tab.id);
});

const getActiveTab = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
};

const requireWebTab = async (tabId) => {
  const tab = tabId ? await chrome.tabs.get(tabId) : await getActiveTab();

  if (!tab?.id) throw new Error('no active tab');
  if (!isAllowedTabUrl(tab.url || '')) {
    throw new Error(`unsupported tab: ${tab.url || '(empty)'} (http/https only)`);
  }
  return tab;
};

const sendToContent = async (tabId, tool, params) => {
  try {
    return await chrome.tabs.sendMessage(tabId, {
      type: 'CURSOR_IN_CHROME_TOOL',
      tool,
      params,
    });
  } catch (_error) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/page-bridge.js'],
    });
    return chrome.tabs.sendMessage(tabId, {
      type: 'CURSOR_IN_CHROME_TOOL',
      tool,
      params,
    });
  }
};

const captureScreenshot = async (tabId) => {
  const tab = await chrome.tabs.get(tabId);
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  return { dataUrl, url: tab.url, title: tab.title };
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.source !== 'cursor-in-chrome-sidepanel') return undefined;

  (async () => {
    try {
      if (message.type === 'LIST_TOOLS') {
        sendResponse(ok({ tools: Object.values(Tools) }));
        return;
      }

      if (message.type === 'RUN_TOOL') {
        const tab = await requireWebTab(message.tabId);
        const tool = message.tool;

        if (tool === Tools.SCREENSHOT) {
          const shot = await captureScreenshot(tab.id);
          sendResponse(ok(shot));
          return;
        }

        const result = await sendToContent(tab.id, tool, message.params || {});
        sendResponse(result);
        return;
      }

      if (message.type === 'GET_ACTIVE_TAB') {
        const tab = await getActiveTab();
        sendResponse(
          ok(
            tab
              ? {
                  id: tab.id,
                  url: tab.url,
                  title: tab.title,
                  allowed: isAllowedTabUrl(tab.url || ''),
                }
              : null,
          ),
        );
        return;
      }

      sendResponse(fail(`unknown message type: ${message.type}`));
    } catch (error) {
      sendResponse(fail(String(error && error.message ? error.message : error)));
    }
  })();

  return true;
});
