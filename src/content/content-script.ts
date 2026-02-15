import { MessageType } from '../shared/messages';
import { MessageObserver } from './message-observer';
import { searchAndSelectContact, sendMessage, readVisibleMessages } from './whatsapp-dom';
import { querySelector, SELECTORS } from './selectors';

class HeyWhatsAppContentScript {
  private messageObserver: MessageObserver;

  constructor() {
    this.messageObserver = new MessageObserver();
    this.setupMessageListener();
    this.waitForWhatsAppReady();
    console.log('[HeyWhatsApp Content] Initialized');
  }

  private waitForWhatsAppReady() {
    const check = setInterval(() => {
      const ready = querySelector(SELECTORS.WHATSAPP_READY);
      if (ready) {
        clearInterval(check);
        console.log('[HeyWhatsApp Content] WhatsApp Web is ready');

        chrome.runtime.sendMessage({ type: MessageType.WHATSAPP_READY });

        this.messageObserver.onNewMessages = (messages) => {
          chrome.runtime.sendMessage({
            type: MessageType.NEW_MESSAGES,
            messages,
          });
        };
        this.messageObserver.start();
      }
    }, 1000);

    // Stop checking after 60s
    setTimeout(() => clearInterval(check), 60000);
  }

  private setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      this.handleMessage(message)
        .then((result) => sendResponse(result))
        .catch((err) => {
          console.error('[HeyWhatsApp Content] Error:', err);
          sendResponse({ error: err.message });
        });
      return true; // async response
    });
  }

  private async handleMessage(message: any): Promise<any> {
    switch (message.type) {
      case MessageType.SEND_MESSAGE: {
        const found = await searchAndSelectContact(message.contactName);
        if (!found) {
          chrome.runtime.sendMessage({
            type: MessageType.CONTACT_NOT_FOUND,
            contactName: message.contactName,
          });
          return { success: false, reason: 'contact_not_found' };
        }
        const sent = await sendMessage(message.messageText);
        if (sent) {
          chrome.runtime.sendMessage({ type: MessageType.MESSAGE_SENT });
          return { success: true };
        }
        chrome.runtime.sendMessage({
          type: MessageType.DOM_ERROR,
          error: 'Failed to send message',
        });
        return { success: false, reason: 'send_failed' };
      }

      case MessageType.READ_MESSAGES: {
        const messages = readVisibleMessages(5);
        chrome.runtime.sendMessage({
          type: MessageType.MESSAGES_READ,
          messages,
        });
        return { success: true, count: messages.length };
      }

      case MessageType.READ_LAST_MESSAGE_FROM: {
        const found = await searchAndSelectContact(message.contactName);
        if (!found) {
          chrome.runtime.sendMessage({
            type: MessageType.CONTACT_NOT_FOUND,
            contactName: message.contactName,
          });
          return { success: false, reason: 'contact_not_found' };
        }
        const msgs = readVisibleMessages(3);
        chrome.runtime.sendMessage({
          type: MessageType.MESSAGES_READ,
          messages: msgs,
        });
        return { success: true, count: msgs.length };
      }

      default:
        return { success: false, reason: 'unknown_message_type' };
    }
  }
}

new HeyWhatsAppContentScript();
