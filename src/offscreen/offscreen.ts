import { WakeWordDetector } from './wake-word';
import { PulseSTTClient } from './stt-client';
import { LightningTTSClient } from './tts-client';
import { AudioPlayer } from './audio-player';
import { MessageType } from '../shared/messages';
import { CONFIG } from '../shared/config';

class OffscreenController {
  private wakeWord: WakeWordDetector;
  private stt: PulseSTTClient;
  private tts: LightningTTSClient;
  private audioPlayer: AudioPlayer;
  private micStream: MediaStream | null = null;
  private isListeningForCommand = false;
  private commandTimeout: ReturnType<typeof setTimeout> | null = null;
  private isSpeaking = false;

  constructor() {
    this.audioPlayer = new AudioPlayer();
    this.tts = new LightningTTSClient(CONFIG.API_KEY, this.audioPlayer);
    this.stt = new PulseSTTClient(CONFIG.API_KEY);
    this.wakeWord = new WakeWordDetector();

    this.setupMessageListener();
    this.setupWakeWordCallbacks();
    this.setupSTTCallbacks();

    console.log('[HeyWhatsApp Offscreen] Controller initialized');
  }

  private setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
      switch (message.type) {
        case MessageType.START_LISTENING:
          this.startWakeWordListening();
          break;
        case MessageType.STOP_LISTENING:
          this.stopAll();
          break;
        case MessageType.SPEAK_TEXT:
          if ('text' in message) {
            this.speak(message.text);
          }
          break;
      }
    });
  }

  private setupWakeWordCallbacks() {
    this.wakeWord.onWakeWord = () => {
      if (this.isSpeaking || this.isListeningForCommand) return;

      chrome.runtime.sendMessage({ type: MessageType.WAKE_WORD_DETECTED });
      this.audioPlayer.playChime('wake-ack');
      this.wakeWord.pause();
      this.startCommandRecording();
    };
  }

  private setupSTTCallbacks() {
    this.stt.onTranscript = (text: string, isFinal: boolean) => {
      chrome.runtime.sendMessage({
        type: MessageType.COMMAND_TRANSCRIBED,
        transcript: text,
        isFinal,
      });

      if (isFinal) {
        this.stopCommandRecording();
        this.wakeWord.resume();
      }
    };
  }

  private async startWakeWordListening() {
    if (this.micStream) {
      // Already have mic access, just start wake word
      this.wakeWord.start();
      return;
    }

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: CONFIG.STT_SAMPLE_RATE,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      this.wakeWord.start();
      console.log('[HeyWhatsApp Offscreen] Microphone acquired, wake word active');
    } catch (err) {
      console.error('[HeyWhatsApp Offscreen] Mic permission error:', err);
      chrome.runtime.sendMessage({ type: MessageType.MIC_PERMISSION_NEEDED });
    }
  }

  private async startCommandRecording() {
    if (!this.micStream) return;

    this.isListeningForCommand = true;
    console.log('[HeyWhatsApp Offscreen] Recording command...');

    try {
      await this.stt.connect();
      this.stt.startStreaming(this.micStream);
    } catch (err) {
      console.error('[HeyWhatsApp Offscreen] STT connection error:', err);
      this.isListeningForCommand = false;
      this.wakeWord.resume();
      chrome.runtime.sendMessage({
        type: MessageType.AUDIO_ERROR,
        error: 'Failed to connect to speech recognition',
      });
      return;
    }

    // Auto-stop after timeout
    this.commandTimeout = setTimeout(() => {
      if (this.isListeningForCommand) {
        console.log('[HeyWhatsApp Offscreen] Command recording timeout');
        this.stt.forceFinalize();
        this.stopCommandRecording();
        this.wakeWord.resume();
      }
    }, CONFIG.COMMAND_TIMEOUT_MS);
  }

  private stopCommandRecording() {
    this.isListeningForCommand = false;
    if (this.commandTimeout) {
      clearTimeout(this.commandTimeout);
      this.commandTimeout = null;
    }
    this.stt.stopStreaming();
    this.stt.disconnect();
  }

  private async speak(text: string) {
    // Pause wake word to avoid hearing our own TTS
    this.isSpeaking = true;
    this.wakeWord.pause();
    chrome.runtime.sendMessage({ type: MessageType.TTS_PLAYBACK_STARTED });

    try {
      await this.tts.synthesizeAndPlay(text);
    } catch (err) {
      console.error('[HeyWhatsApp Offscreen] TTS error:', err);
    }

    this.isSpeaking = false;
    chrome.runtime.sendMessage({ type: MessageType.TTS_PLAYBACK_ENDED });
    this.wakeWord.resume();
  }

  private stopAll() {
    this.wakeWord.stop();
    this.stt.disconnect();
    this.isSpeaking = false;
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
  }
}

new OffscreenController();
