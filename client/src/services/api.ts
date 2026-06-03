import axios from 'axios';
import type {
  ApiResponse,
  PlayerStatus,
  NextSongResponse,
  ImportTask,
  AppSettings,
  Song,
  MusicPlatform,
  PlayerAction,
} from '@shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 120s - LLM + TTS can take a while
});

// [M14] Safe data extractor - throws if data is missing instead of returning undefined
function extractData<T>(res: { data: ApiResponse<T> }): T {
  if (!res.data.success || res.data.data === undefined || res.data.data === null) {
    throw new Error(res.data.error || 'API returned no data');
  }
  return res.data.data;
}

// Player APIs
export async function getPlayerStatus(): Promise<PlayerStatus> {
  const res = await api.get<ApiResponse<PlayerStatus>>('/player/status');
  return extractData(res);
}

export async function getNextSong(): Promise<NextSongResponse> {
  const res = await api.get<ApiResponse<NextSongResponse>>('/player/next');
  return extractData(res);
}

export async function controlPlayer(action: PlayerAction): Promise<unknown> {
  const res = await api.post<ApiResponse>('/player/control', { action });
  return extractData(res);
}

export async function setVolume(volume: number): Promise<PlayerStatus> {
  const res = await api.post<ApiResponse<PlayerStatus>>('/player/volume', { volume });
  return extractData(res);
}

export async function toggleMute(): Promise<PlayerStatus> {
  const res = await api.post<ApiResponse<PlayerStatus>>('/player/mute');
  return extractData(res);
}

export async function seekTo(time: number): Promise<PlayerStatus> {
  const res = await api.post<ApiResponse<PlayerStatus>>('/player/seek', { time });
  return extractData(res);
}

// Playlist Import APIs
export async function importPlaylist(platform: MusicPlatform, url: string): Promise<{ taskId: string }> {
  const res = await api.post<ApiResponse<{ taskId: string }>>('/playlists/import', { platform, url });
  return extractData(res);
}

export async function getImportStatus(taskId: string): Promise<ImportTask> {
  const res = await api.get<ApiResponse<ImportTask>>(`/playlists/import/${taskId}`);
  return extractData(res);
}

// Songs API
export async function getSongs(platform?: MusicPlatform): Promise<Song[]> {
  const res = await api.get<ApiResponse<Song[]>>('/songs', { params: { platform } });
  return extractData(res);
}

// History API
export async function getHistory(): Promise<Song[]> {
  const res = await api.get<ApiResponse<Song[]>>('/history');
  return extractData(res);
}

// Queue API
export async function getQueue(): Promise<Song[]> {
  const res = await api.get<ApiResponse<Song[]>>('/player/queue');
  return extractData(res);
}

// Like/Favorite APIs
export async function likeSong(songId: string): Promise<void> {
  await api.post(`/songs/${songId}/like`);
}

export async function unlikeSong(songId: string): Promise<void> {
  await api.delete(`/songs/${songId}/like`);
}

export async function isLiked(songId: string): Promise<boolean> {
  const res = await api.get<ApiResponse<{ liked: boolean }>>(`/songs/${songId}/like`);
  return extractData(res).liked;
}

export async function getLikedSongs(): Promise<Song[]> {
  const res = await api.get<ApiResponse<Song[]>>('/liked');
  return extractData(res);
}

// AI API
export async function getGreeting(): Promise<string> {
  const res = await api.post<ApiResponse<{ greeting: string }>>('/ai/greeting');
  return extractData(res).greeting;
}

// TTS APIs
export async function getTTSVoices(): Promise<{ id: string; name: string; language: string; gender: string }[]> {
  const res = await api.get<ApiResponse<{ id: string; name: string; language: string; gender: string }[]>>('/tts/voices');
  return extractData(res);
}

export async function synthesizeTTS(text: string, voice?: string, style?: string): Promise<string> {
  const res = await api.post<ApiResponse<{ audioUrl: string }>>('/tts/synthesize', { text, voice, style });
  return extractData(res).audioUrl;
}

export async function clearTTSCache(): Promise<number> {
  const res = await api.post<ApiResponse<{ cleared: number }>>('/tts/clear-cache');
  return extractData(res).cleared;
}

// Settings APIs
export async function getSettings(): Promise<AppSettings> {
  const res = await api.get<ApiResponse<AppSettings>>('/settings');
  return extractData(res);
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const res = await api.post<ApiResponse<AppSettings>>('/settings', settings);
  return extractData(res);
}
