export const CONFIG = {
  // Smallest.ai API endpoints
  TTS_ENDPOINT: 'https://waves-api.smallest.ai/api/v1/lightning-v3.1/stream',
  STT_WS_ENDPOINT: 'wss://waves-api.smallest.ai/api/v1/pulse/get_text',
  API_KEY: 'sk_a8581bd0ce362e76e3b9e7191eeaada8',

  // TTS defaults
  TTS_VOICE_ID: 'sandra',
  TTS_SAMPLE_RATE: 16000,
  TTS_SPEED: 1.0,
  TTS_OUTPUT_FORMAT: 'pcm' as const,

  // STT defaults
  STT_SAMPLE_RATE: 16000,
  STT_CHANNELS: 1,
  STT_LANGUAGE: 'en',

  // Wake word
  WAKE_PHRASE: 'hey whatsapp',
  WAKE_PHRASE_VARIANTS: ['hey whatsapp', 'hey whats app', "hey what's app", 'hey what sapp'],

  // Polling / observation
  MESSAGE_POLL_INTERVAL_MS: 3000,

  // Offscreen document
  OFFSCREEN_URL: 'offscreen.html',

  // Command recording timeout (ms)
  COMMAND_TIMEOUT_MS: 30000,
} as const;
