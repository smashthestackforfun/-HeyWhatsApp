export class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private isPlaying = false;
  private resolveFinish: (() => void) | null = null;
  private activeSourceCount = 0;

  startPlayback(sampleRate: number) {
    this.audioContext = new AudioContext({ sampleRate });
    this.nextStartTime = this.audioContext.currentTime;
    this.isPlaying = true;
    this.activeSourceCount = 0;
  }

  enqueueChunk(pcmData: ArrayBuffer) {
    if (!this.audioContext || !this.isPlaying) return;

    const int16 = new Int16Array(pcmData);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768.0;
    }

    const audioBuffer = this.audioContext.createBuffer(
      1,
      float32.length,
      this.audioContext.sampleRate
    );
    audioBuffer.copyToChannel(float32, 0);

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);

    const startTime = Math.max(this.nextStartTime, this.audioContext.currentTime);
    source.start(startTime);
    this.nextStartTime = startTime + audioBuffer.duration;

    this.activeSourceCount++;
    source.onended = () => {
      this.activeSourceCount--;
      if (this.activeSourceCount === 0 && !this.isPlaying) {
        this.resolveFinish?.();
      }
    };
  }

  async finishPlayback(): Promise<void> {
    this.isPlaying = false;
    if (this.activeSourceCount === 0) {
      this.cleanup();
      return;
    }
    return new Promise<void>((resolve) => {
      this.resolveFinish = () => {
        this.cleanup();
        resolve();
      };
    });
  }

  private cleanup() {
    this.audioContext?.close();
    this.audioContext = null;
    this.resolveFinish = null;
  }

  playChime(name: string) {
    const audio = new Audio(chrome.runtime.getURL(`assets/sounds/${name}.mp3`));
    audio.play().catch((e) => console.warn('[HeyWhatsApp] Chime play failed:', e));
  }
}
