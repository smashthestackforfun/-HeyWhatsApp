// WhatsApp Web DOM selectors with fallbacks.
// data-testid attributes are more stable than class names.
// Each array is tried in order; first match wins.

export const SELECTORS = {
  SEARCH_INPUT: [
    '[data-testid="chat-list-search"]',
    'div[contenteditable="true"][data-tab="3"]',
    'div[title="Search input textbox"]',
  ],

  MESSAGE_INPUT: [
    '[data-testid="conversation-compose-box-input"]',
    'div[contenteditable="true"][data-tab="10"]',
    'footer div[contenteditable="true"]',
  ],

  SEND_BUTTON: [
    '[data-testid="send"]',
    'button[data-testid="send"]',
    'span[data-icon="send"]',
  ],

  SEARCH_RESULT_ITEM: [
    '[data-testid="cell-frame-container"]',
    '[data-testid="chat-list-item"]',
  ],

  SEARCH_RESULT_NAME: [
    'span[data-testid="cell-frame-title"] span',
    'span[dir="auto"][title]',
  ],

  MESSAGE_LIST: [
    '[data-testid="conversation-panel-messages"]',
    'div[data-tab="8"]',
  ],

  MESSAGE_BUBBLE_INCOMING: [
    'div.message-in',
  ],

  MESSAGE_SENDER: [
    'span[data-testid="msg-meta"] span',
  ],

  MESSAGE_TEXT: [
    'span.selectable-text span',
    'span[data-testid="msg-text"] span',
  ],

  CHAT_HEADER_NAME: [
    '#main header span[data-testid="conversation-info-header-chat-title"]',
    '#main header span[dir="auto"][title]',
  ],

  NEW_CHAT_BUTTON: [
    '[data-testid="chat-list-header-menu-new-chat"]',
    'span[data-icon="new-chat-outline"]',
  ],

  // Chat list sidebar for detecting unread messages
  CHAT_LIST_CONTAINER: [
    '[data-testid="chat-list"]',
    '#pane-side',
  ],

  CHAT_LIST_ITEM: [
    '[data-testid="list-item-link"]',
    'div[data-testid="cell-frame-container"]',
  ],

  UNREAD_BADGE: [
    'span[data-testid="icon-unread-count"]',
    'span.aumms1qt',  // fallback class
  ],

  CHAT_LIST_ITEM_NAME: [
    'span[data-testid="cell-frame-title"] span[dir="auto"]',
    'span[title][dir="auto"]',
  ],

  CHAT_LIST_LAST_MESSAGE: [
    'span[data-testid="last-msg-status"] span[dir="ltr"]',
    'div[data-testid="cell-frame-secondary"] span[dir="ltr"]',
  ],

  // WhatsApp ready indicators
  WHATSAPP_READY: [
    '[data-testid="chat-list"]',
    '#pane-side',
    'div[data-testid="default-user"]',
  ],
} as const;

export function querySelector(selectorList: readonly string[]): Element | null {
  for (const sel of selectorList) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}

export function querySelectorAll(selectorList: readonly string[]): Element[] {
  for (const sel of selectorList) {
    const els = document.querySelectorAll(sel);
    if (els.length > 0) return Array.from(els);
  }
  return [];
}
