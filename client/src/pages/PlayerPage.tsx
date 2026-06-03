import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Settings, SkipBack, Play, Pause, SkipForward, Volume2, VolumeX, Radio, Heart, ListMusic, ChevronUp, ChevronDown } from 'lucide-react';
import { useAudio } from '../hooks/useAudio';
import type { Song } from '@shared/types';
import * as api from '../services/api';

// 从封面图片提取主色调 (带取消机制)
function extractDominantColor(imageUrl: string): { promise: Promise<string>; cancel: () => void } {
  let cancelled = false;
  const promise = new Promise<string>((resolve) => {
    const defaultColor = '20, 20, 30';
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return resolve(defaultColor);
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(defaultColor);
        ctx.drawImage(img, 0, 0, 40, 40);
        const data = ctx.getImageData(0, 0, 40, 40).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 16) {
          r += data[i]; g += data[i + 1]; b += data[i + 2];
          count++;
        }
        r = Math.round((r / count) * 0.4 + 20 * 0.6);
        g = Math.round((g / count) * 0.4 + 20 * 0.6);
        b = Math.round((b / count) * 0.4 + 30 * 0.6);
        resolve(`${r}, ${g}, ${b}`);
      };
      img.onerror = () => resolve(defaultColor);
      img.src = imageUrl;
    } catch {
      resolve(defaultColor);
    }
  });
  return { promise, cancel: () => { cancelled = true; } };
}

export default function PlayerPage() {
  const {
    playerState, currentSong, introduction, currentTime, duration,
    volume, isMuted, isLoading, greeting,
    playNext, togglePlay, skipNext, setVolumeLevel, toggleMuteState, seek, loadGreeting,
  } = useAudio();

  const [isLiked, setIsLiked] = useState(false);
  const [bgColor, setBgColor] = useState('20, 20, 30');
  const [queue, setQueue] = useState<Song[]>([]);
  const [showQueue, setShowQueue] = useState(false);
  const [introExpanded, setIntroExpanded] = useState(false);
  const colorCancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    loadGreeting();
  }, [loadGreeting]);

  // Check like status when song changes
  useEffect(() => {
    if (currentSong) {
      api.isLiked(currentSong.id).then(setIsLiked).catch(() => setIsLiked(false));
      setIntroExpanded(false);
    }
  }, [currentSong]);

  // Load queue when song changes
  useEffect(() => {
    if (currentSong) {
      api.getQueue().then(setQueue).catch(() => {});
    }
  }, [currentSong]);

  // [L5] Extract dominant color with cancellation
  useEffect(() => {
    if (colorCancelRef.current) {
      colorCancelRef.current();
    }
    if (currentSong?.albumCover) {
      const { promise, cancel } = extractDominantColor(currentSong.albumCover);
      colorCancelRef.current = cancel;
      promise.then(setBgColor);
    }
    return () => {
      if (colorCancelRef.current) {
        colorCancelRef.current();
      }
    };
  }, [currentSong?.albumCover]);

  const handleToggleLike = useCallback(async () => {
    if (!currentSong) return;
    try {
      if (isLiked) {
        await api.unlikeSong(currentSong.id);
        setIsLiked(false);
      } else {
        await api.likeSong(currentSong.id);
        setIsLiked(true);
      }
    } catch {}
  }, [currentSong, isLiked]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    seek(percent * duration);
  };

  // [H8] SkipBack restarts current song, SkipForward goes to next
  const handleSkipBack = useCallback(() => {
    seek(0);
  }, [seek]);

  return (
    <div
      className="h-full flex flex-col animate-fade-in transition-colors duration-1000"
      style={{ backgroundColor: `rgb(${bgColor})` }}
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between px-6 h-12 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-accent-primary" />
          <span className="text-lg font-semibold text-white">Claudio</span>
        </div>
        <Link to="/settings" className="btn-icon">
          <Settings className="w-5 h-5" />
        </Link>
      </header>

      {/* [L10] Main content with semantic landmark */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 overflow-hidden">
        {!currentSong ? (
          /* Welcome / No Song State */
          <div className="text-center animate-fade-in max-w-sm">
            <div className="w-48 h-48 mx-auto mb-8 rounded-2xl bg-bg-card flex items-center justify-center shadow-album">
              <Radio className="w-20 h-20 text-accent-primary animate-pulse-slow" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-3">Claudio AI电台</h1>
            <p className="text-text-secondary text-sm mb-2">{greeting || '将你的音乐品味蒸馏成专属AI电台主播'}</p>
            <p className="text-text-muted text-xs mb-8">点击下方按钮开始收听</p>
            <button
              onClick={playNext}
              disabled={isLoading}
              className="btn-primary px-8 py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'AI主播正在准备...' : '开始收听'}
            </button>
            {isLoading && (
              <p className="text-text-muted text-xs mt-3 animate-pulse">
                正在生成歌曲介绍和语音，约需30秒...
              </p>
            )}
            <div className="mt-6">
              <Link to="/import" className="text-accent-primary text-sm hover:underline">
                导入歌单，获得更好的体验
              </Link>
            </div>
          </div>
        ) : (
          /* Player State */
          <div className="w-full max-w-sm animate-slide-up">
            {/* Album Cover */}
            <div className="relative mx-auto w-56 h-56 sm:w-64 sm:h-64 mb-5">
              <div
                className={`w-full h-full rounded-2xl overflow-hidden shadow-album ${
                  playerState === 'playing' ? 'animate-spin-slow' : ''
                }`}
              >
                <img
                  src={currentSong.albumCover}
                  alt={currentSong.album}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,' + encodeURIComponent(
                      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect fill="#141414" width="300" height="300"/><circle cx="150" cy="150" r="60" fill="#1DB954" opacity="0.3"/><circle cx="150" cy="150" r="30" fill="#1DB954" opacity="0.5"/></svg>'
                    );
                  }}
                />
              </div>
              {/* Playing indicator */}
              {playerState === 'playing' && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                  <div className="w-1 h-3 bg-accent-primary rounded-full animate-pulse" />
                  <div className="w-1 h-4 bg-accent-primary rounded-full animate-pulse" style={{ animationDelay: '0.15s' }} />
                  <div className="w-1 h-2 bg-accent-primary rounded-full animate-pulse" style={{ animationDelay: '0.3s' }} />
                </div>
              )}
            </div>

            {/* Song Info + Like Button */}
            <div className="flex items-center gap-3 mb-3 px-2">
              <div className="flex-1 min-w-0 text-center">
                <h2 className="text-xl font-bold text-white truncate">{currentSong.name}</h2>
                <p className="text-sm text-accent-muted mt-0.5 truncate">{currentSong.artist}</p>
              </div>
              <button
                onClick={handleToggleLike}
                className="btn-icon flex-shrink-0"
                aria-label={isLiked ? '取消收藏' : '收藏'}
              >
                <Heart
                  className={`w-5 h-5 transition-colors ${
                    isLiked ? 'text-red-500 fill-red-500' : 'text-text-muted hover:text-white'
                  }`}
                />
              </button>
            </div>

            {/* AI Introduction */}
            {introduction && (
              <div
                className="bg-bg-card rounded-lg p-3 mb-4 mx-2 cursor-pointer hover:bg-bg-hover transition-colors"
                onClick={() => setIntroExpanded(!introExpanded)}
              >
                <p className={`text-xs text-text-secondary leading-relaxed italic ${introExpanded ? '' : 'line-clamp-4'}`}>
                  "{introduction}"
                </p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-text-muted">{introExpanded ? '点击收起' : '点击展开'}</span>
                  <span className="text-xs text-accent-primary">— Claudio</span>
                </div>
              </div>
            )}

            {/* [M8] Progress Bar with ARIA attributes */}
            <div className="px-2 mb-4">
              <div
                className="w-full h-1.5 bg-bg-divider rounded-full cursor-pointer group relative"
                onClick={handleProgressClick}
                role="slider"
                tabIndex={0}
                aria-label="播放进度"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') seek(Math.min(currentTime + 5, duration));
                  if (e.key === 'ArrowLeft') seek(Math.max(currentTime - 5, 0));
                }}
              >
                <div
                  className="h-full bg-accent-primary rounded-full relative transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm" />
                </div>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-text-muted">{formatTime(currentTime)}</span>
                <span className="text-xs text-text-muted">{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-6 mb-3">
              <button onClick={handleSkipBack} className="btn-icon w-10 h-10" aria-label="上一首">
                <SkipBack className="w-5 h-5 fill-current" />
              </button>
              <button
                onClick={togglePlay}
                className="btn-primary w-14 h-14 flex items-center justify-center"
                aria-label={playerState === 'playing' ? '暂停' : '播放'}
              >
                {playerState === 'playing' ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>
              <button onClick={skipNext} className="btn-icon w-10 h-10" aria-label="下一首">
                <SkipForward className="w-5 h-5 fill-current" />
              </button>
            </div>

            {/* [M8] Volume with ARIA attributes */}
            <div className="flex items-center gap-2 px-8 mb-4">
              <button onClick={toggleMuteState} className="btn-icon" aria-label={isMuted ? '取消静音' : '静音'}>
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <div
                className="flex-1 h-1 bg-bg-divider rounded-full cursor-pointer group"
                role="slider"
                tabIndex={0}
                aria-label="音量"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((isMuted ? 0 : volume) * 100)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const percent = (e.clientX - rect.left) / rect.width;
                  setVolumeLevel(percent);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') setVolumeLevel(Math.min(volume + 0.1, 1));
                  if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') setVolumeLevel(Math.max(volume - 0.1, 0));
                }}
              >
                <div
                  className="h-full bg-white rounded-full relative"
                  style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>

            {/* Queue Toggle */}
            <div className="mx-2">
              <button
                onClick={() => setShowQueue(!showQueue)}
                className="flex items-center gap-2 text-text-muted text-xs hover:text-white transition-colors w-full py-2"
              >
                <ListMusic className="w-4 h-4" />
                <span>即将播放 ({queue.length})</span>
                {showQueue ? <ChevronDown className="w-3 h-3 ml-auto" /> : <ChevronUp className="w-3 h-3 ml-auto" />}
              </button>

              {/* Queue List */}
              {showQueue && queue.length > 0 && (
                <div className="bg-bg-card rounded-lg overflow-hidden mt-1 max-h-40 overflow-y-auto">
                  {queue.map((song, i) => (
                    <div key={`${song.id}-${i}`} className="flex items-center gap-3 px-3 py-2 hover:bg-bg-hover transition-colors">
                      <span className="text-text-muted text-xs w-4 text-right">{i + 1}</span>
                      <img
                        src={song.albumCover}
                        alt={song.album}
                        className="w-8 h-8 rounded object-cover flex-shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-xs truncate">{song.name}</p>
                        <p className="text-text-muted text-xs truncate">{song.artist}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* [L10] Bottom Nav with semantic <nav> */}
      <nav className="flex items-center justify-center gap-8 px-6 py-3 safe-bottom flex-shrink-0">
        <Link to="/player" className="text-accent-primary text-xs font-medium">
          播放器
        </Link>
        <Link to="/import" className="text-text-muted text-xs hover:text-white transition-colors">
          导入歌单
        </Link>
        <Link to="/settings" className="text-text-muted text-xs hover:text-white transition-colors">
          设置
        </Link>
      </nav>
    </div>
  );
}
