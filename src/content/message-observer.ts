import { querySelector, querySelectorAll, SELECTORS } from './selectors';
import { IncomingMessage } from '../shared/messages';

export class MessageObserver {
  private chatListObserver: MutationObserver | null = null;
  private activeConvoObserver: MutationObserver | null = null;
  private isActive = false;
  private seenMessageHashes = new Set<string>();
  private previousUnreadChats = new Set<string>();

  public onNewMessages: ((messages: IncomingMessage[]) => void) | null = null;

  start() {
    this.isActive = true;
    this.observeChatList();
    this.observeActiveConversation();
    console.log('[HeyWhatsApp Observer] Started');
  }

  stop() {
    this.isActive = false;
    this.chatListObserver?.disconnect();
    this.activeConvoObserver?.disconnect();
    this.chatListObserver = null;
    this.activeConvoObserver = null;
  }

  // Observe the chat list sidebar for new unread badges
  private observeChatList() {
    const container = querySelector(SELECTORS.CHAT_LIST_CONTAINER);
    if (!container) {
      if (this.isActive) {
        setTimeout(() => this.observeChatList(), 2000);
      }
      return;
    }

    // Take initial snapshot of unread chats
    this.snapshotUnreadChats();

    this.chatListObserver = new MutationObserver(() => {
      this.checkForNewUnreadChats();
    });

    this.chatListObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  private snapshotUnreadChats() {
    this.previousUnreadChats.clear();
    const items = querySelectorAll(SELECTORS.CHAT_LIST_ITEM);
    for (const item of items) {
      const badge = item.querySelector(SELECTORS.UNREAD_BADGE.join(', '));
      if (badge) {
        const nameEl = item.querySelector(SELECTORS.CHAT_LIST_ITEM_NAME.join(', '));
        const name = nameEl?.textContent?.trim() || '';
        if (name) {
          this.previousUnreadChats.add(name);
        }
      }
    }
  }

  private checkForNewUnreadChats() {
    const items = querySelectorAll(SELECTORS.CHAT_LIST_ITEM);
    const currentUnread = new Map<string, string>();

    for (const item of items) {
      const badge = item.querySelector(SELECTORS.UNREAD_BADGE.join(', '));
      if (!badge) continue;

      const nameEl = item.querySelector(SELECTORS.CHAT_LIST_ITEM_NAME.join(', '));
      const name = nameEl?.textContent?.trim() || '';
      if (!name) continue;

      // Get preview text from chat list
      const previewEl = item.querySelector(SELECTORS.CHAT_LIST_LAST_MESSAGE.join(', '));
      const preview = previewEl?.textContent?.trim() || '';
      currentUnread.set(name, preview);
    }

    // Find newly unread chats (not in previous snapshot)
    const newMessages: IncomingMessage[] = [];
    for (const [name, preview] of currentUnread) {
      if (!this.previousUnreadChats.has(name) && preview) {
        const hash = `${name}:${preview.substring(0, 50)}`;
        if (!this.seenMessageHashes.has(hash)) {
          this.seenMessageHashes.add(hash);
          newMessages.push({
            sender: name,
            text: preview,
            timestamp: new Date().toISOString(),
            isGroup: false, // Can't easily determine from sidebar
          });
        }
      }
    }

    // Update snapshot
    this.previousUnreadChats.clear();
    for (const name of currentUnread.keys()) {
      this.previousUnreadChats.add(name);
    }

    if (newMessages.length > 0) {
      this.onNewMessages?.(newMessages);
    }

    // Prune seen hashes to prevent unbounded growth
    if (this.seenMessageHashes.size > 500) {
      const arr = [...this.seenMessageHashes];
      this.seenMessageHashes = new Set(arr.slice(-300));
    }
  }

  // Observe the currently active conversation for incoming messages
  private observeActiveConversation() {
    const container = querySelector(SELECTORS.MESSAGE_LIST);
    if (!container) {
      if (this.isActive) {
        setTimeout(() => this.observeActiveConversation(), 2000);
      }
      return;
    }

    this.activeConvoObserver = new MutationObserver((mutations) => {
      const newMessages: IncomingMessage[] = [];

      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue;

          const incoming = node.classList.contains('message-in')
            ? node
            : node.querySelector('.message-in');

          if (!incoming) continue;

          const textEl = incoming.querySelector(SELECTORS.MESSAGE_TEXT.join(', '));
          if (!textEl) continue;

          const text = textEl.textContent?.trim() || '';
          const hash = `active:${text.substring(0, 50)}:${Date.now()}`;
          if (this.seenMessageHashes.has(hash)) continue;
          this.seenMessageHashes.add(hash);

          const senderEl = incoming.querySelector(SELECTORS.MESSAGE_SENDER.join(', '));

          newMessages.push({
            sender: senderEl?.textContent?.trim() || 'Unknown',
            text,
            timestamp: new Date().toISOString(),
            isGroup: !!senderEl,
          });
        }
      }

      if (newMessages.length > 0) {
        this.onNewMessages?.(newMessages);
      }
    });

    this.activeConvoObserver.observe(container, {
      childList: true,
      subtree: true,
    });

    // Re-observe when navigating to a different chat
    const mainPanel = document.querySelector('#main');
    if (mainPanel) {
      const navObserver = new MutationObserver(() => {
        // Chat changed, re-attach observer to new message list
        this.activeConvoObserver?.disconnect();
        setTimeout(() => {
          if (this.isActive) this.observeActiveConversation();
        }, 500);
      });
      navObserver.observe(mainPanel, { childList: true });
    }
  }
}
