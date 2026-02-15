import { querySelector, querySelectorAll, SELECTORS } from './selectors';

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function simulateTyping(element: Element, text: string): void {
  const el = element as HTMLElement;
  el.focus();
  el.textContent = '';

  // execCommand triggers React's synthetic event system properly
  document.execCommand('insertText', false, text);

  // Dispatch input event as fallback
  el.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: text,
  }));
}

function clearInput(element: Element): void {
  const el = element as HTMLElement;
  el.focus();
  // Select all and delete
  document.execCommand('selectAll');
  document.execCommand('delete');
}

function waitForElement(
  selectorList: readonly string[],
  timeoutMs = 5000
): Promise<Element> {
  return new Promise((resolve, reject) => {
    const el = querySelector(selectorList);
    if (el) return resolve(el);

    const observer = new MutationObserver(() => {
      const el = querySelector(selectorList);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element not found: ${selectorList[0]}`));
    }, timeoutMs);
  });
}

export async function searchAndSelectContact(contactName: string): Promise<boolean> {
  // Step 1: Find or activate search input
  let searchInput = querySelector(SELECTORS.SEARCH_INPUT);
  if (!searchInput) {
    const newChatBtn = querySelector(SELECTORS.NEW_CHAT_BUTTON);
    if (newChatBtn) {
      (newChatBtn as HTMLElement).click();
      await delay(500);
    }
  }

  // Step 2: Type contact name into search
  try {
    searchInput = await waitForElement(SELECTORS.SEARCH_INPUT, 3000);
  } catch {
    console.error('[HeyWhatsApp] Search input not found');
    return false;
  }

  clearInput(searchInput);
  await delay(100);
  simulateTyping(searchInput, contactName);

  // Step 3: Wait for search results
  await delay(1500);

  // Step 4: Find matching contact
  const results = querySelectorAll(SELECTORS.SEARCH_RESULT_ITEM);
  const normalizedSearch = contactName.toLowerCase();

  for (const result of results) {
    const nameEl = result.querySelector(
      SELECTORS.SEARCH_RESULT_NAME.join(', ')
    );
    if (nameEl) {
      const name = (nameEl.textContent || '').trim().toLowerCase();
      if (name.includes(normalizedSearch) || normalizedSearch.includes(name)) {
        (result as HTMLElement).click();
        await delay(500);
        return true;
      }
    }
  }

  // Fallback: click first result if only one
  if (results.length === 1) {
    (results[0] as HTMLElement).click();
    await delay(500);
    return true;
  }

  // Clear the search to restore chat list
  if (searchInput) {
    clearInput(searchInput);
    // Press Escape to close search
    searchInput.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true,
    }));
  }

  return false;
}

export async function sendMessage(text: string): Promise<boolean> {
  let msgInput: Element;
  try {
    msgInput = await waitForElement(SELECTORS.MESSAGE_INPUT, 3000);
  } catch {
    console.error('[HeyWhatsApp] Message input not found');
    return false;
  }

  simulateTyping(msgInput, text);
  await delay(300);

  // Try clicking send button
  const sendBtn = querySelector(SELECTORS.SEND_BUTTON);
  if (sendBtn) {
    (sendBtn as HTMLElement).click();
    return true;
  }

  // Fallback: press Enter
  msgInput.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
  }));
  return true;
}

export function readVisibleMessages(count = 5): Array<{
  sender: string;
  text: string;
  isIncoming: boolean;
}> {
  const messages: Array<{ sender: string; text: string; isIncoming: boolean }> = [];
  const bubbles = querySelectorAll(SELECTORS.MESSAGE_BUBBLE_INCOMING);
  const recentBubbles = bubbles.slice(-count);

  for (const bubble of recentBubbles) {
    const textEl = bubble.querySelector(SELECTORS.MESSAGE_TEXT.join(', '));
    if (!textEl) continue;

    const senderEl = bubble.querySelector(SELECTORS.MESSAGE_SENDER.join(', '));
    messages.push({
      sender: senderEl?.textContent?.trim() || getCurrentChatName() || 'Unknown',
      text: textEl.textContent?.trim() || '',
      isIncoming: true,
    });
  }

  return messages;
}

export function getCurrentChatName(): string {
  const header = querySelector(SELECTORS.CHAT_HEADER_NAME);
  return header?.textContent?.trim() || '';
}
