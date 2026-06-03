import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

const TTS_API_URL = process.env.MIMO_TTS_URL || 'https://token-plan-cn.xiaomimimo.com/v1/chat/completions';

// Preset voices for MiMo TTS
export interface TTSVoice {
  id: string;
  name: string;
  language: string;
  gender: string;
}

export const TTS_VOICES: TTSVoice[] = [
  { id: 'mimo_default', name: 'MiMo-默认', language: '中英', gender: '-' },
  { id: '冰糖', name: '冰糖', language: '中文', gender: '女性' },
  { id: '茉莉', name: '茉莉', language: '中文', gender: '女性' },
  { id: '苏打', name: '苏打', language: '中文', gender: '男性' },
  { id: '白桦', name: '白桦', language: '中文', gender: '男性' },
  { id: 'Mia', name: 'Mia', language: '英文', gender: '女性' },
  { id: 'Chloe', name: 'Chloe', language: '英文', gender: '女性' },
  { id: 'Milo', name: 'Milo', language: '英文', gender: '男性' },
  { id: 'Dean', name: 'Dean', language: '英文', gender: '男性' },
];

const AUDIO_DIR = path.join(__dirname, '../../data/audio');

function ensureAudioDir() {
  if (!fs.existsSync(AUDIO_DIR)) {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
  }
}

export class TTSService {
  /**
   * Synthesize speech using MiMo-V2.5-TTS
   * @param text - Text to synthesize
   * @param voice - Voice ID (preset voice name like "苏打", "冰糖", etc.)
   * @param style - Optional style instruction (e.g. "温暖磁性的语气")
   * @returns URL path to the generated audio file
   */
  async synthesize(text: string, voice: string = '苏打', style?: string): Promise<{ url: string; duration: number }> {
    const apiKey = process.env.MIMO_API_KEY;
    if (!apiKey) {
      console.warn('MIMO_API_KEY not set, skipping TTS');
      return { url: '', duration: 0 };
    }

    // Check cache first
    const cacheKey = this.getCacheKey(text, voice);
    const cachedPath = path.join(AUDIO_DIR, `${cacheKey}.wav`);
    if (fs.existsSync(cachedPath)) {
      const stats = fs.statSync(cachedPath);
      // WAV: 24kHz, 16-bit mono = 48000 bytes/sec
      const duration = Math.round(stats.size / 48000);
      return { url: `/api/audio/file/${cacheKey}.wav`, duration };
    }

    try {
      const messages: Array<{ role: string; content: string }> = [];

      // Style/voice instruction as user message
      if (style) {
        messages.push({ role: 'user', content: style });
      }

      // Target text as assistant message
      messages.push({ role: 'assistant', content: text });

      const response = await fetch(TTS_API_URL, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'mimo-v2.5-tts',
          messages,
          audio: {
            format: 'wav',
            voice,
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`TTS API error ${response.status}: ${errText}`);
      }

      const data = await response.json() as { choices?: Array<{ message?: { audio?: { data?: string } } }> };
      const audioBase64 = data.choices?.[0]?.message?.audio?.data;

      if (!audioBase64) {
        throw new Error('No audio data in TTS response');
      }

      // Save to file
      ensureAudioDir();
      const audioBuffer = Buffer.from(audioBase64, 'base64');
      fs.writeFileSync(cachedPath, audioBuffer);

      // WAV: 24kHz, 16-bit mono = 48000 bytes/sec
      const duration = Math.round(audioBuffer.length / 48000);
      return { url: `/api/audio/file/${cacheKey}.wav`, duration };
    } catch (error) {
      console.error('TTS synthesis failed:', error);
      return { url: '', duration: 0 };
    }
  }

  // Generate a real WAV file with a gentle tone (demo when no API key)
  private generateDemoAudio(text: string): string {
    ensureAudioDir();
    const id = uuidv4().slice(0, 8);
    const filePath = path.join(AUDIO_DIR, `demo-${id}.wav`);

    // Generate a short gentle sine-wave WAV (2 seconds, 440Hz, fading)
    const sampleRate = 24000;
    const durationSec = 2;
    const numSamples = sampleRate * durationSec;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = numSamples * blockAlign;
    const fileSize = 44 + dataSize;

    const buf = Buffer.alloc(fileSize);

    // WAV header
    buf.write('RIFF', 0);
    buf.writeUInt32LE(fileSize - 8, 4);
    buf.write('WAVE', 8);
    buf.write('fmt ', 12);
    buf.writeUInt32LE(16, 16);        // subchunk1 size
    buf.writeUInt16LE(1, 20);         // PCM
    buf.writeUInt16LE(numChannels, 22);
    buf.writeUInt32LE(sampleRate, 24);
    buf.writeUInt32LE(byteRate, 28);
    buf.writeUInt16LE(blockAlign, 32);
    buf.writeUInt16LE(bitsPerSample, 34);
    buf.write('data', 36);
    buf.writeUInt32LE(dataSize, 40);

    // Generate gentle sine wave with fade in/out
    const freq = 440;
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      // Fade envelope
      let envelope = 1;
      const fadeIn = 0.1;
      const fadeOut = 0.3;
      if (t < fadeIn) envelope = t / fadeIn;
      else if (t > durationSec - fadeOut) envelope = (durationSec - t) / fadeOut;

      const sample = Math.sin(2 * Math.PI * freq * t) * 0.3 * envelope;
      const intSample = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
      buf.writeInt16LE(intSample, 44 + i * 2);
    }

    fs.writeFileSync(filePath, buf);
    return `/api/audio/file/demo-${id}.wav`;
  }

  // Cache key based on text + voice
  private getCacheKey(text: string, voice: string): string {
    const hash = crypto.createHash('md5').update(`${voice}:${text}`).digest('hex');
    return `tts-${hash}`;
  }

  // Get available voices
  getVoices(): TTSVoice[] {
    return TTS_VOICES;
  }
}

export const ttsService = new TTSService();
