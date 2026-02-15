import { MessageType, ExtensionMessage, IncomingMessage } from '../shared/messages';
import { parseCommand, ParsedCommand } from '../shared/command-parser';
import { CONFIG } from '../shared/config';

let offscreenCreated = false;

async function ensureOffscreenDocument(): Promise<void> {
  if (offscreenCreated) {
    try {
      const hasDoc = await (chrome.offscreen as any).hasDocument();
      if (hasDoc) return;
    } catch {
      // hasDocument not available, fall through to create
    }
  }

  try {
    await chrome.offscreen.createDocument({
      url: CONFIG.OFFSCREEN_URL,
      reasons: [
        chrome.offscreen.Reason.USER_MEDIA,
        chrome.offscreen.Reason.AUDIO_PLAYBACK,
      ],
      justification: 'Audio recording for speech recognition and TTS playback',
    });
    offscreenCreated = true;
  } catch (e: any) {
    // Document may already exist
    if (!e.message?.includes('Only a single offscreen')) {
      console.error('[HeyWhatsApp SW] Failed to create offscreen doc:', e);
    }
    offscreenCreated = true;
  }
}

function formatMessagesForTTS(messages: IncomingMessage[]): string {
  if (messages.length === 0) return '';
  if (messages.length === 1) {
    const m = messages[0];
    const prefix = m.isGroup ? `In ${m.groupName}, ${m.sender} says` : `${m.sender} says`;
    return `${prefix}: ${m.text}`;
  }
  return `You have ${messages.length} new messages. ` +
    messages.map((m) => {
      const prefix = m.isGroup ? `In ${m.groupName}, ${m.sender} says` : `${m.sender} says`;
      return `${prefix}: ${m.text}`;
    }).join('. ');
}

async function findWhatsAppTab(): Promise<number | null> {
  const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
  return tabs.length > 0 ? tabs[0].id ?? null : null;
}

async function dispatchCommand(parsed: ParsedCommand, rawTranscript: string) {
  const tabId = await findWhatsAppTab();
  if (!tabId) {
    await ensureOffscreenDocument();
    chrome.runtime.sendMessage({
      type: MessageType.SPEAK_TEXT,
      text: 'WhatsApp Web is not open. Please open it first.',
    });
    return;
  }

  switch (parsed.action) {
    case 'send_message':
      chrome.tabs.sendMessage(tabId, {
        type: MessageType.SEND_MESSAGE,
        contactName: parsed.contactName,
        messageText: parsed.messageText,
      });
      break;

    case 'read_messages':
      chrome.tabs.sendMessage(tabId, {
        type: MessageType.READ_MESSAGES,
      });
      break;

    case 'read_last_from':
      chrome.tabs.sendMessage(tabId, {
        type: MessageType.READ_LAST_MESSAGE_FROM,
        contactName: parsed.contactName,
      });
      break;

    case 'unknown':
      await ensureOffscreenDocument();
      chrome.runtime.sendMessage({
        type: MessageType.SPEAK_TEXT,
        text: `I didn't understand: ${rawTranscript}. Try saying: send a message to John saying hello.`,
      });
      break;
  }
}

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, sender, sendResponse) => {
    handleMessage(message, sender).catch(console.error);
    return false;
  }
);

async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): Promise<void> {
  switch (message.type) {
    case MessageType.WHATSAPP_READY:
      console.log('[HeyWhatsApp SW] WhatsApp Web ready');
      await ensureOffscreenDocument();
      chrome.runtime.sendMessage({ type: MessageType.START_LISTENING });
      break;

    case MessageType.WAKE_WORD_DETECTED:
      console.log('[HeyWhatsApp SW] Wake word detected');
      break;

    case MessageType.COMMAND_TRANSCRIBED:
      if ('isFinal' in message && message.isFinal && 'transcript' in message) {
        console.log('[HeyWhatsApp SW] Command:', message.transcript);
        const parsed = parseCommand(message.transcript);
        await dispatchCommand(parsed, message.transcript);
      }
      break;

    case MessageType.NEW_MESSAGES:
      if ('messages' in message && message.messages.length > 0) {
        const text = formatMessagesForTTS(message.messages);
        if (text) {
          await ensureOffscreenDocument();
          chrome.runtime.sendMessage({ type: MessageType.SPEAK_TEXT, text });
        }
      }
      break;

    case MessageType.MESSAGE_SENT:
      await ensureOffscreenDocument();
      chrome.runtime.sendMessage({
        type: MessageType.SPEAK_TEXT,
        text: 'Message sent successfully.',
      });
      break;

    case MessageType.CONTACT_NOT_FOUND:
      if ('contactName' in message) {
        await ensureOffscreenDocument();
        chrome.runtime.sendMessage({
          type: MessageType.SPEAK_TEXT,
          text: `I could not find a contact named ${message.contactName}.`,
        });
      }
      break;

    case MessageType.MESSAGES_READ:
      if ('messages' in message) {
        const msgs = (message as any).messages as Array<{ sender: string; text: string }>;
        if (msgs.length === 0) {
          await ensureOffscreenDocument();
          chrome.runtime.sendMessage({
            type: MessageType.SPEAK_TEXT,
            text: 'No recent messages found.',
          });
        } else {
          const text = msgs.map((m) => `${m.sender} says: ${m.text}`).join('. ');
          await ensureOffscreenDocument();
          chrome.runtime.sendMessage({ type: MessageType.SPEAK_TEXT, text });
        }
      }
      break;

    case MessageType.DOM_ERROR:
      if ('error' in message) {
        await ensureOffscreenDocument();
        chrome.runtime.sendMessage({
          type: MessageType.SPEAK_TEXT,
          text: `Something went wrong: ${(message as any).error}`,
        });
      }
      break;

    case MessageType.MIC_PERMISSION_NEEDED:
      chrome.tabs.create({
        url: chrome.runtime.getURL('mic-permission.html'),
      });
      break;

    case MessageType.MIC_PERMISSION_GRANTED:
      await ensureOffscreenDocument();
      chrome.runtime.sendMessage({ type: MessageType.START_LISTENING });
      break;
  }
}

// Keep-alive: periodically ping the offscreen document
setInterval(async () => {
  if (offscreenCreated) {
    try {
      const hasDoc = await (chrome.offscreen as any).hasDocument();
      if (!hasDoc) {
        offscreenCreated = false;
        // Check if WhatsApp tab is open before recreating
        const tabId = await findWhatsAppTab();
        if (tabId) {
          await ensureOffscreenDocument();
          chrome.runtime.sendMessage({ type: MessageType.START_LISTENING });
        }
      }
    } catch {
      // hasDocument not available
    }
  }
}, 30000);

chrome.runtime.onInstalled.addListener(() => {
  console.log('[HeyWhatsApp] Extension installed');
});
