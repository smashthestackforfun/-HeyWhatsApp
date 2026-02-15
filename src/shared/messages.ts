export enum MessageType {
  // Service Worker -> Offscreen
  START_LISTENING = 'START_LISTENING',
  STOP_LISTENING = 'STOP_LISTENING',
  SPEAK_TEXT = 'SPEAK_TEXT',

  // Offscreen -> Service Worker
  WAKE_WORD_DETECTED = 'WAKE_WORD_DETECTED',
  COMMAND_TRANSCRIBED = 'COMMAND_TRANSCRIBED',
  TTS_PLAYBACK_STARTED = 'TTS_PLAYBACK_STARTED',
  TTS_PLAYBACK_ENDED = 'TTS_PLAYBACK_ENDED',
  AUDIO_ERROR = 'AUDIO_ERROR',
  MIC_PERMISSION_NEEDED = 'MIC_PERMISSION_NEEDED',
  MIC_PERMISSION_GRANTED = 'MIC_PERMISSION_GRANTED',

  // Service Worker -> Content Script
  SEND_MESSAGE = 'SEND_MESSAGE',
  READ_MESSAGES = 'READ_MESSAGES',
  READ_LAST_MESSAGE_FROM = 'READ_LAST_MESSAGE_FROM',
  GET_STATUS = 'GET_STATUS',

  // Content Script -> Service Worker
  MESSAGE_SENT = 'MESSAGE_SENT',
  NEW_MESSAGES = 'NEW_MESSAGES',
  CONTACT_NOT_FOUND = 'CONTACT_NOT_FOUND',
  DOM_ERROR = 'DOM_ERROR',
  MESSAGES_READ = 'MESSAGES_READ',
  WHATSAPP_READY = 'WHATSAPP_READY',
}

export interface BaseMessage {
  type: MessageType;
}

export interface StartListeningMessage extends BaseMessage {
  type: MessageType.START_LISTENING;
}

export interface StopListeningMessage extends BaseMessage {
  type: MessageType.STOP_LISTENING;
}

export interface SpeakTextMessage extends BaseMessage {
  type: MessageType.SPEAK_TEXT;
  text: string;
}

export interface WakeWordDetectedMessage extends BaseMessage {
  type: MessageType.WAKE_WORD_DETECTED;
}

export interface CommandTranscribedMessage extends BaseMessage {
  type: MessageType.COMMAND_TRANSCRIBED;
  transcript: string;
  isFinal: boolean;
}

export interface SendMessageCommand extends BaseMessage {
  type: MessageType.SEND_MESSAGE;
  contactName: string;
  messageText: string;
}

export interface ReadMessagesCommand extends BaseMessage {
  type: MessageType.READ_MESSAGES;
}

export interface ReadLastMessageFromCommand extends BaseMessage {
  type: MessageType.READ_LAST_MESSAGE_FROM;
  contactName: string;
}

export interface MessageSentMessage extends BaseMessage {
  type: MessageType.MESSAGE_SENT;
}

export interface IncomingMessage {
  sender: string;
  text: string;
  timestamp: string;
  isGroup: boolean;
  groupName?: string;
}

export interface NewMessagesMessage extends BaseMessage {
  type: MessageType.NEW_MESSAGES;
  messages: IncomingMessage[];
}

export interface ContactNotFoundMessage extends BaseMessage {
  type: MessageType.CONTACT_NOT_FOUND;
  contactName: string;
}

export interface DomErrorMessage extends BaseMessage {
  type: MessageType.DOM_ERROR;
  error: string;
}

export interface MessagesReadMessage extends BaseMessage {
  type: MessageType.MESSAGES_READ;
  messages: Array<{ sender: string; text: string; isIncoming: boolean }>;
}

export interface WhatsAppReadyMessage extends BaseMessage {
  type: MessageType.WHATSAPP_READY;
}

export type ExtensionMessage =
  | StartListeningMessage
  | StopListeningMessage
  | SpeakTextMessage
  | WakeWordDetectedMessage
  | CommandTranscribedMessage
  | SendMessageCommand
  | ReadMessagesCommand
  | ReadLastMessageFromCommand
  | MessageSentMessage
  | NewMessagesMessage
  | ContactNotFoundMessage
  | DomErrorMessage
  | MessagesReadMessage
  | WhatsAppReadyMessage
  | BaseMessage;
