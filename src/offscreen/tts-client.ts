import { CONFIG } from '../shared/config';
import { AudioPlayer } from './audio-player';

export class LightningTTSClient {
  private apiKey: string;
  private audioPlayer: AudioPlayer;

  constructor(apiKey: string, audioPlayer: AudioPlayer) {
    this.apiKey = apiKey;
    this.audioPlayer = audioPlayer;
  }

  async synthesizeAndPlay(text: string): Promise<void> {
    const response = await fetch(CONFIG.TTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        voice_id: CONFIG.TTS_VOICE_ID,
        sample_rate: CONFIG.TTS_SAMPLE_RATE,
        speed: CONFIG.TTS_SPEED,
        language: 'en',
        output_format: CONFIG.TTS_OUTPUT_FORMAT,
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`TTS API error: ${response.status} ${response.statusText} - ${body}`);
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    this.audioPlayer.startPlayback(CONFIG.TTS_SAMPLE_RATE);

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events: "data: <content>\n\n"
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const event of events) {
          const lines = event.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.substring(6).trim();
            if (data === '[DONE]') continue;

            try {
              const audioBase64 = this.extractAudioData(data);
              if (audioBase64) {
                const audioBytes = this.base64ToArrayBuffer(audioBase64);
                this.audioPlayer.enqueueChunk(audioBytes);
              }
            } catch (e) {
              console.warn('[HeyWhatsApp TTS] Failed to process chunk:', e);
            }
          }
        }
      }
    } finally {
      await this.audioPlayer.finishPlayback();
    }
  }

  private extractAudioData(data: string): string | null {
    // Try parsing as JSON first (may contain { audio: "base64..." })
    try {
      const parsed = JSON.parse(data);
      return parsed.audio || parsed.data || null;
    } catch {
      // Assume raw base64 string
      return data;
    }
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
