export interface ParsedCommand {
  action: 'send_message' | 'read_messages' | 'read_last_from' | 'unknown';
  contactName?: string;
  messageText?: string;
}

const SEND_PATTERNS = [
  /(?:send\s+(?:a\s+)?message\s+to\s+)(.+?)\s+(?:saying|that\s+says|with(?:\s+the\s+message)?)\s+(.+)/i,
  /(?:tell\s+)(.+?)\s+(?:that|to\s+say)\s+(.+)/i,
  /(?:message\s+)(.+?)\s+(?:saying|that)\s+(.+)/i,
  /(?:send\s+to\s+)(.+?)\s+(.+)/i,
  /(?:text\s+)(.+?)\s+(?:saying|that)\s+(.+)/i,
];

const READ_ALL_PATTERN = /(?:read|check|show|what\s+are)\s+(?:my\s+)?(?:new\s+)?(?:unread\s+)?messages/i;

const READ_FROM_PATTERNS = [
  /(?:read|what(?:'s|\s+is))\s+(?:the\s+)?(?:last\s+)?messages?\s+from\s+(.+)/i,
  /(?:what\s+did)\s+(.+?)\s+(?:say|send|write|message)/i,
  /(?:any\s+messages?\s+from)\s+(.+)/i,
];

export function parseCommand(transcript: string): ParsedCommand {
  const text = transcript.trim();

  // Check send patterns
  for (const pattern of SEND_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        action: 'send_message',
        contactName: match[1].trim(),
        messageText: match[2].trim(),
      };
    }
  }

  // Check read all messages
  if (READ_ALL_PATTERN.test(text)) {
    return { action: 'read_messages' };
  }

  // Check read from specific contact
  for (const pattern of READ_FROM_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      return {
        action: 'read_last_from',
        contactName: match[1].trim(),
      };
    }
  }

  return { action: 'unknown' };
}
