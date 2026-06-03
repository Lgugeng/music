import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import type { Song, PlayerState, NextSongResponse } from '@shared/types';
import * as api from '../services/api';

interface AudioContextType {
  playerState: PlayerState;
  currentSong: Song | null;
  introduction: string;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLoading: boolean;
  greeting: string;
  playNext: () => Promise<void>;
  togglePlay: () => void;
  skipNext: () => Promise<void>;
  setVolumeLevel: (vol: number) => void;
  toggleMuteState: () => void;
  seek: (time: number) => void;
  loadGreeting: () => Promise<void>;
}

const AudioContext = createContext<AudioContextType | null>(null);

const CROSSFADE_SECONDS = 2.5;

export function AudioProvider({ children }: { children: ReactNode }) {
  const [playerState, setPlayerState] = useState<PlayerState>('stopped');
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [introduction, setIntroduction] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [greeting, setGreeting] = useState('');

  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const songAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentSongRef = useRef<Song | null>(null);
  const songAudioUrlRef = useRef('');
  const isTransitioningRef = useRef(false);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAdvancingRef = useRef(false); // 防止重复触发 playNext
  const ttsFallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null); // TTS结束兜底
  // Simulation fallback
  const songTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const songStartRef = useRef(0);
  const songDurationRef = useRef(0);

  const userVolumeRef = useRef(0.7);
  const isMutedRef = useRef(false);

  useEffect(() => { userVolumeRef.current = volume; }, [volume]);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);

  // Initialize audio elements (runs once)
  useEffect(() => {
    const tts = new Audio();
    tts.volume = 0.7;
    ttsAudioRef.current = tts;

    const song = new Audio();
    song.volume = 0;
    song.preload = 'auto';
    song.loop = false; // 禁止循环
    songAudioRef.current = song;

    // --- TTS events ---
    tts.ontimeupdate = () => {
      if (!tts.duration || !isFinite(tts.duration)) return;
      const remaining = tts.duration - tts.currentTime;
      if (remaining <= CROSSFADE_SECONDS && !isTransitioningRef.current && songAudioUrlRef.current) {
        isTransitioningRef.current = true;
        startCrossfade(tts, song);
      }
    };

    tts.onended = () => {
      if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }
      if (isAdvancingRef.current) return; // 正在切歌，忽略
      if (!isTransitioningRef.current) {
        startRealSongPlayback();
      } else {
        tts.volume = 0;
      }
    };

    tts.onerror = (e) => {
      console.error('TTS audio error:', e);
      if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }
      if (!isAdvancingRef.current) startRealSongPlayback();
    };

    tts.onloadedmetadata = () => {
      // 如果TTS音频时长为0或无效，直接播放歌曲
      if (!tts.duration || !isFinite(tts.duration) || tts.duration <= 0.1) {
        console.warn('TTS has zero/invalid duration, starting song immediately');
        if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }
        if (!isAdvancingRef.current) startRealSongPlayback();
      }
    };

    // --- Song events ---
    song.ontimeupdate = () => {
      if (song.duration && isFinite(song.duration)) {
        setCurrentTime(song.currentTime);
        setDuration(song.duration);
      }
    };

    song.onended = () => {
      if (isAdvancingRef.current) return; // 防止重复触发
      isAdvancingRef.current = true;
      // 停止歌曲，防止重复播放
      song.pause();
      song.currentTime = 0;
      setTimeout(() => {
        playNextRef.current?.().finally(() => {
          isAdvancingRef.current = false;
        });
      }, 500);
    };

    song.onerror = (e) => {
      console.error('Song audio error:', e);
      const cs = currentSongRef.current;
      if (cs && !isAdvancingRef.current) startSimulationFallback(cs);
    };

    song.onloadedmetadata = () => {
      if (song.duration && isFinite(song.duration)) {
        setDuration(song.duration);
      }
    };

    return () => {
      tts.pause();
      tts.src = '';
      song.pause();
      song.src = '';
      stopSongTimer();
      stopFade();
      if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }
    };
  }, []);

  useEffect(() => {
    const vol = isMuted ? 0 : volume;
    if (ttsAudioRef.current && !isTransitioningRef.current) {
      ttsAudioRef.current.volume = vol;
    }
    if (songAudioRef.current && !isTransitioningRef.current) {
      songAudioRef.current.volume = vol;
    }
  }, [volume, isMuted]);

  const stopFade = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  }, []);

  const stopSongTimer = useCallback(() => {
    if (songTimerRef.current) {
      clearInterval(songTimerRef.current);
      songTimerRef.current = null;
    }
  }, []);

  const startCrossfade = useCallback((tts: HTMLAudioElement, song: HTMLAudioElement) => {
    const songUrl = songAudioUrlRef.current;
    if (!songUrl) return;

    song.src = songUrl;
    song.currentTime = 0;
    song.loop = false;
    const effectiveVol = isMutedRef.current ? 0 : userVolumeRef.current;
    song.volume = 0;
    song.play().catch((err) => {
      console.warn('Crossfade song play blocked:', err);
      isTransitioningRef.current = false;
      stopFade();
      // 歌曲播放失败，直接开始播放歌曲（会触发simulation fallback）
      if (!isAdvancingRef.current) startRealSongPlayback();
    });

    setPlayerState('playing');

    const steps = 20;
    const intervalMs = (CROSSFADE_SECONDS * 1000) / steps;
    let step = 0;

    stopFade();
    fadeIntervalRef.current = setInterval(() => {
      step++;
      const progress = step / steps;
      tts.volume = effectiveVol * (1 - progress);
      song.volume = effectiveVol * progress;

      if (step >= steps) {
        stopFade();
        tts.volume = 0;
        song.volume = effectiveVol;
        isTransitioningRef.current = false;
      }
    }, intervalMs);
  }, [stopFade]);

  const startRealSongPlayback = useCallback(() => {
    if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }
    const songAudio = songAudioRef.current;
    const songData = currentSongRef.current;
    const songUrl = songAudioUrlRef.current;

    if (!songAudio || !songData) return;

    if (songUrl) {
      // 停止当前播放
      songAudio.pause();
      songAudio.src = songUrl;
      songAudio.currentTime = 0;
      songAudio.loop = false;
      songAudio.volume = isMutedRef.current ? 0 : userVolumeRef.current;
      setPlayerState('playing');
      setCurrentTime(0);
      songAudio.play().catch((err) => {
        console.warn('Song audio play blocked, falling back to simulation:', err);
        startSimulationFallback(songData);
      });
    } else {
      startSimulationFallback(songData);
    }
  }, []);

  const startSimulationFallback = useCallback((song: Song) => {
    setPlayerState('playing');
    setDuration(song.duration);
    setCurrentTime(0);
    songStartRef.current = Date.now();
    songDurationRef.current = song.duration;

    stopSongTimer();
    songTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - songStartRef.current) / 1000;
      if (elapsed >= songDurationRef.current) {
        stopSongTimer();
        setCurrentTime(songDurationRef.current);
        if (!isAdvancingRef.current) {
          isAdvancingRef.current = true;
          setTimeout(() => {
            playNextRef.current?.().finally(() => {
              isAdvancingRef.current = false;
            });
          }, 500);
        }
      } else {
        setCurrentTime(elapsed);
      }
    }, 200);
  }, [stopSongTimer]);

  const playNextRef = useRef<(() => Promise<void>) | null>(null);

  const loadGreeting = useCallback(async () => {
    try {
      const g = await api.getGreeting();
      setGreeting(g);
    } catch (err) {
      console.error('Failed to load greeting:', err);
    }
  }, []);

  const playNext = useCallback(async () => {
    setIsLoading(true);
    stopSongTimer();
    stopFade();
    isTransitioningRef.current = false;
    if (ttsFallbackRef.current) { clearTimeout(ttsFallbackRef.current); ttsFallbackRef.current = null; }

    // 完全停止当前播放
    const songAudio = songAudioRef.current;
    const ttsAudio = ttsAudioRef.current;
    if (songAudio) {
      songAudio.pause();
      songAudio.removeAttribute('src');
      songAudio.load(); // 释放资源
    }
    if (ttsAudio) {
      ttsAudio.pause();
      ttsAudio.removeAttribute('src');
      ttsAudio.load();
    }

    try {
      const data: NextSongResponse = await api.getNextSong();

      currentSongRef.current = data.song;
      songAudioUrlRef.current = data.songAudioUrl || '';
      setCurrentSong(data.song);
      setIntroduction(data.introduction);
      setPlayerState('loading');
      setCurrentTime(0);
      setDuration(data.song.duration);

      // Play TTS introduction
      if (ttsAudio && data.audioUrl && (data.audioUrl.endsWith('.wav') || data.audioUrl.endsWith('.mp3'))) {
        ttsAudio.src = data.audioUrl;
        ttsAudio.volume = isMuted ? 0 : volume;
        try {
          await ttsAudio.play();
          setPlayerState('playing');
          // 兜底：如果TTS的onended没有触发，强制开始播放歌曲
          if (ttsFallbackRef.current) clearTimeout(ttsFallbackRef.current);
          const ttsDuration = (ttsAudio.duration && isFinite(ttsAudio.duration)) ? ttsAudio.duration : 60;
          ttsFallbackRef.current = setTimeout(() => {
            ttsFallbackRef.current = null;
            if (!isAdvancingRef.current && !isTransitioningRef.current) {
              console.warn('TTS fallback: forcing song playback after timeout');
              startRealSongPlayback();
            }
          }, (ttsDuration + 3) * 1000); // TTS时长 + 3秒缓冲
        } catch (playErr) {
          console.warn('TTS play blocked, starting song:', playErr);
          startRealSongPlayback();
        }
      } else {
        startRealSongPlayback();
      }
    } catch (err) {
      console.error('Failed to get next song:', err);
      setPlayerState('stopped');
    } finally {
      setIsLoading(false);
    }
  }, [volume, isMuted, stopSongTimer, stopFade, startRealSongPlayback]);

  playNextRef.current = playNext;

  const togglePlay = useCallback(() => {
    const songAudio = songAudioRef.current;
    const ttsAudio = ttsAudioRef.current;

    if (playerState === 'playing') {
      if (songAudio && !songAudio.paused && songAudioUrlRef.current) {
        songAudio.pause();
      } else {
        stopSongTimer();
        songDurationRef.current = songDurationRef.current - (Date.now() - songStartRef.current) / 1000;
      }
      if (ttsAudio && !ttsAudio.paused) ttsAudio.pause();
      stopFade();
      setPlayerState('paused');
    } else if (playerState === 'paused') {
      setPlayerState('playing');
      if (songAudio && songAudioUrlRef.current && songAudio.paused && songAudio.currentTime > 0) {
        songAudio.play().catch(() => {});
      } else if (!songAudioUrlRef.current && currentSongRef.current) {
        songStartRef.current = Date.now();
        stopSongTimer();
        songTimerRef.current = setInterval(() => {
          const elapsed = (Date.now() - songStartRef.current) / 1000;
          if (elapsed >= songDurationRef.current) {
            stopSongTimer();
            setCurrentTime(songDurationRef.current);
            if (!isAdvancingRef.current) {
              isAdvancingRef.current = true;
              setTimeout(() => {
                playNextRef.current?.().finally(() => { isAdvancingRef.current = false; });
              }, 500);
            }
          } else {
            setCurrentTime(elapsed);
          }
        }, 200);
      }
      if (ttsAudio && ttsAudio.paused && ttsAudio.currentTime > 0) {
        ttsAudio.play().catch(() => {});
      }
    }
  }, [playerState, stopSongTimer, stopFade]);

  const skipNext = useCallback(async () => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;
    stopFade();
    isTransitioningRef.current = false;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    if (songAudioRef.current) {
      songAudioRef.current.pause();
      songAudioRef.current.removeAttribute('src');
      songAudioRef.current.load();
    }
    stopSongTimer();
    try {
      await playNext();
    } finally {
      isAdvancingRef.current = false;
    }
  }, [stopSongTimer, stopFade, playNext]);

  const setVolumeLevel = useCallback((vol: number) => {
    const v = Math.max(0, Math.min(1, vol));
    setVolume(v);
    setIsMuted(v === 0);
    api.setVolume(v).catch(() => {});
  }, []);

  const toggleMuteState = useCallback(() => {
    setIsMuted(prev => {
      const newMuted = !prev;
      const vol = volume;
      if (!isTransitioningRef.current) {
        if (ttsAudioRef.current) ttsAudioRef.current.volume = newMuted ? 0 : vol;
        if (songAudioRef.current) songAudioRef.current.volume = newMuted ? 0 : vol;
      }
      return newMuted;
    });
    api.toggleMute().catch(() => {});
  }, [volume]);

  const seek = useCallback((time: number) => {
    const songAudio = songAudioRef.current;
    if (songAudio && songAudioUrlRef.current && songAudio.duration && isFinite(songAudio.duration)) {
      songAudio.currentTime = Math.max(0, Math.min(time, songAudio.duration));
      setCurrentTime(songAudio.currentTime);
    } else {
      setCurrentTime(time);
      songStartRef.current = Date.now() - time * 1000;
    }
    api.seekTo(time).catch(() => {});
  }, []);

  const value: AudioContextType = {
    playerState,
    currentSong,
    introduction,
    currentTime,
    duration,
    volume,
    isMuted,
    isLoading,
    greeting,
    playNext,
    togglePlay,
    skipNext,
    setVolumeLevel,
    toggleMuteState,
    seek,
    loadGreeting,
  };

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio(): AudioContextType {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be used within AudioProvider');
  return ctx;
}
