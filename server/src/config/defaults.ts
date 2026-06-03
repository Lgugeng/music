import type { AppSettings } from '../../../shared/types';

// [L2] Shared default settings constant (used by server.ts and player.service.ts)
export const DEFAULT_SETTINGS: AppSettings = {
  voiceId: '苏打',
  voiceName: '苏打 (中文男声)',
  speechRate: 1.0,
  pitch: 0,
  autoPlay: true,
  crossfadeDuration: 3,
};
