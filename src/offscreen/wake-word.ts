import { CONFIG } from '../shared/config';

export class WakeWordDetector {
  private recognition: any = null;
  private isActive = false;
  private isPaused = false;
  public onWakeWord: (() => void) | null = null;

  constructor() {
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      console.error('[HeyWhatsApp] SpeechRecognition API not available');
      return;
    }

    this.recognition = new SpeechRecognitionCtor();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase().trim();
        for (const variant of CONFIG.WAKE_PHRASE_VARIANTS) {
          if (transcript.includes(variant)) {
            console.log('[HeyWhatsApp] Wake word detected in:', transcript);
            this.onWakeWord?.();
            return;
          }
        }
      }
    };

    this.recognition.onend = () => {
      if (this.isActive && !this.isPaused) {
        setTimeout(() => {
          if (this.isActive && !this.isPaused) {
            try {
              this.recognition?.start();
            } catch {
              // Already started
            }
          }
        }, 300);
      }
    };

    this.recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        console.error('[HeyWhatsApp] Microphone access denied');
      }
      // 'no-speech', 'aborted', 'network' — onend will handle restart
    };
  }

  start() {
    if (!this.recognition) return;
    this.isActive = true;
    this.isPaused = false;
    try {
      this.recognition.start();
      console.log('[HeyWhatsApp] Wake word detection started');
    } catch {
      // Already started
    }
  }

  stop() {
    this.isActive = false;
    this.isPaused = false;
    this.recognition?.stop();
  }

  pause() {
    this.isPaused = true;
    this.recognition?.stop();
  }

  resume() {
    if (!this.isActive || !this.recognition) return;
    this.isPaused = false;
    try {
      this.recognition.start();
    } catch {
      // Already started
    }
  }
}
