import { CONFIG } from '../shared/config';

export class PulseSTTClient {
  private ws: WebSocket | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private apiKey: string;
  private isStreaming = false;

  public onTranscript: ((text: string, isFinal: boolean) => void) | null = null;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = `${CONFIG.STT_WS_ENDPOINT}?authorization=Bearer ${encodeURIComponent(this.apiKey)}&language=${CONFIG.STT_LANGUAGE}&sample_rate=${CONFIG.STT_SAMPLE_RATE}`;
      this.ws = new WebSocket(url);

      const timeout = setTimeout(() => {
        reject(new Error('Pulse STT WebSocket connection timeout'));
        this.ws?.close();
      }, 10000);

      this.ws.onopen = () => {
        clearTimeout(timeout);
        console.log('[HeyWhatsApp STT] WebSocket connected');

        // Send config handshake
        this.ws?.send(JSON.stringify({
          type: 'config',
          sample_rate: CONFIG.STT_SAMPLE_RATE,
          language: CONFIG.STT_LANGUAGE,
          encoding: 'pcm_s16le',
          channels: CONFIG.STT_CHANNELS,
        }));
        resolve();
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          const text = data.text || data.transcript || '';
          const isFinal = data.is_final ?? data.isFinal ?? false;
          if (text) {
            this.onTranscript?.(text, isFinal);
          }
        } catch (e) {
          console.warn('[HeyWhatsApp STT] Message parse error:', e);
        }
      };

      this.ws.onerror = (err) => {
        clearTimeout(timeout);
        console.error('[HeyWhatsApp STT] WebSocket error:', err);
        reject(err);
      };

      this.ws.onclose = () => {
        console.log('[HeyWhatsApp STT] WebSocket closed');
        this.isStreaming = false;
      };
    });
  }

  startStreaming(mediaStream: MediaStream) {
    this.isStreaming = true;
    this.audioContext = new AudioContext({ sampleRate: CONFIG.STT_SAMPLE_RATE });
    this.sourceNode = this.audioContext.createMediaStreamSource(mediaStream);

    const bufferSize = 4096;
    this.processorNode = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

    this.processorNode.onaudioprocess = (event: AudioProcessingEvent) => {
      if (!this.isStreaming || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return;
      }

      const inputData = event.inputBuffer.getChannelData(0);
      const pcm16 = this.float32ToInt16(inputData);
      const base64Audio = this.arrayBufferToBase64(pcm16.buffer as ArrayBuffer);

      this.ws.send(JSON.stringify({
        type: 'audio',
        data: base64Audio,
      }));
    };

    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.audioContext.destination);
  }

  stopStreaming() {
    this.isStreaming = false;
    this.processorNode?.disconnect();
    this.sourceNode?.disconnect();
    this.audioContext?.close().catch(() => {});
    this.processorNode = null;
    this.sourceNode = null;
    this.audioContext = null;
  }

  forceFinalize() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'end' }));
    }
  }

  disconnect() {
    this.stopStreaming();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private float32ToInt16(float32Array: Float32Array): Int16Array {
    const int16Array = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16Array;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}
