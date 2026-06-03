import { getDb } from '../db/database';
import { aiService } from './ai.service';
import { ttsService } from './tts.service';
import { playlistService, fetchSongAudioUrl } from './playlist.service';
import { arcService } from './arc.service';
import { DEFAULT_SETTINGS } from '../config/defaults';
import type { Song, PlayerState, PlayerStatus, NextSongResponse, AppSettings } from '../../../shared/types';

export class PlayerService {
  private currentSong: Song | null = null;
  private playerState: PlayerState = 'stopped';
  private currentTime: number = 0;
  private volume: number = 0.7;
  private isMuted: boolean = false;
  private playedSongIds: Set<string> = new Set();
  private playStartTime: number = 0;

  private getSettings(): AppSettings {
    const db = getDb();
    const user = db.getUser('default');
    return user ? JSON.parse(user.settings) : DEFAULT_SETTINGS;
  }

  // [H2] Clear playedSongIds when it grows larger than the song library
  private prunePlayedSongs(): void {
    const totalSongs = playlistService.getAllSongs().length;
    if (totalSongs > 0 && this.playedSongIds.size >= totalSongs) {
      this.playedSongIds.clear();
    }
  }

  getStatus(): PlayerStatus {
    if (this.playerState === 'playing' && this.currentSong) {
      const elapsed = (Date.now() - this.playStartTime) / 1000;
      this.currentTime = Math.min(elapsed, this.currentSong.duration);
    }

    return {
      state: this.playerState,
      currentSong: this.currentSong,
      currentTime: this.currentTime,
      duration: this.currentSong?.duration || 0,
      volume: this.volume,
      isMuted: this.isMuted,
    };
  }

  async getNextSong(): Promise<NextSongResponse> {
    this.prunePlayedSongs();

    const songs = playlistService.getAllSongs();
    if (songs.length === 0) {
      throw new Error('No songs available. Please import a playlist first.');
    }

    // 使用情绪弧线引擎选歌，而不是纯随机
    let nextSong = arcService.selectSongForPhase(songs, this.playedSongIds);
    const settings = this.getSettings();

    // 获取弧线上下文，传给AI生成弧线感知的介绍
    const arcContext = arcService.getArcPromptContext();
    const prevSong = this.currentSong;
    const transitionContext = arcService.getTransitionContext(prevSong, nextSong);
    const fullContext = arcContext + transitionContext;

    // Generate AI introduction text with arc context
    const introductionText = await aiService.generateSongIntroduction(nextSong, null, fullContext);

    // Generate TTS audio for the introduction
    let audioUrl = '';
    let ttsDuration = 0;
    try {
      const ttsStyle = '温暖磁性、略带慵懒的电台主播语气';
      const ttsResult = await ttsService.synthesize(introductionText, settings.voiceId, ttsStyle);
      if (ttsResult.url) {
        audioUrl = ttsResult.url;
        ttsDuration = ttsResult.duration;
      }
    } catch (err) {
      console.error('TTS generation failed:', err);
    }

    // Override song duration with TTS audio duration if available
    if (ttsDuration > 0) {
      nextSong = { ...nextSong, duration: ttsDuration };
    }

    // Fetch real song audio URL
    let songAudioUrl = '';
    try {
      songAudioUrl = await fetchSongAudioUrl(nextSong);
      if (songAudioUrl) {
        console.log(`Got song audio URL for ${nextSong.name}: ${songAudioUrl.substring(0, 80)}...`);
      }
    } catch (err) {
      console.error('Failed to fetch song audio URL:', err);
    }

    this.recordPlay(nextSong);
    arcService.advance(nextSong); // 更新情绪弧线状态
    this.currentSong = nextSong;
    this.playerState = 'playing';
    this.currentTime = 0;
    this.playStartTime = Date.now();

    return {
      song: nextSong,
      audioUrl,
      songAudioUrl,
      introduction: introductionText,
    };
  }

  private recordPlay(song: Song) {
    const db = getDb();
    this.playedSongIds.add(song.id);
    db.addPlayHistory('default', song.id);
  }

  play(): PlayerStatus {
    if (this.currentSong && this.playerState === 'paused') {
      this.playerState = 'playing';
      this.playStartTime = Date.now() - this.currentTime * 1000;
    }
    return this.getStatus();
  }

  pause(): PlayerStatus {
    if (this.playerState === 'playing') {
      this.playerState = 'paused';
      this.currentTime = (Date.now() - this.playStartTime) / 1000;
    }
    return this.getStatus();
  }

  setVolume(vol: number): PlayerStatus {
    this.volume = Math.max(0, Math.min(1, vol));
    this.isMuted = this.volume === 0;
    return this.getStatus();
  }

  toggleMute(): PlayerStatus {
    this.isMuted = !this.isMuted;
    return this.getStatus();
  }

  seek(time: number): PlayerStatus {
    this.currentTime = Math.max(0, time);
    if (this.currentSong) {
      this.currentTime = Math.min(this.currentTime, this.currentSong.duration);
    }
    this.playStartTime = Date.now() - this.currentTime * 1000;
    return this.getStatus();
  }

  getHistory(): Song[] {
    const db = getDb();
    return db.getPlayHistory('default');
  }

  getQueue(count: number = 5): Song[] {
    const songs = playlistService.getAllSongs();
    if (songs.length === 0) return [];

    const available = songs.filter(s => !this.playedSongIds.has(s.id));
    const pool = available.length > 0 ? available : songs;

    // [L8] Fisher-Yates shuffle for uniform distribution
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count);
  }
}

export const playerService = new PlayerService();
