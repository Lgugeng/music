import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Music, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import type { MusicPlatform, ImportTask } from '@shared/types';
import * as api from '../services/api';
import { useAudio } from '../hooks/useAudio';

const PLATFORMS: { id: MusicPlatform; name: string; placeholder: string }[] = [
  { id: 'netease', name: '网易云', placeholder: 'https://music.163.com/playlist?id=123456' },
  { id: 'qq', name: 'QQ音乐', placeholder: 'https://y.qq.com/n/ryqq/playlist/123456' },
  { id: 'spotify', name: 'Spotify', placeholder: 'https://open.spotify.com/playlist/37i9dQZF1DX...' },
];

export default function ImportPage() {
  const navigate = useNavigate();
  const { playNext } = useAudio();
  const [selectedPlatform, setSelectedPlatform] = useState<MusicPlatform>('netease');
  const [url, setUrl] = useState('');
  const [task, setTask] = useState<ImportTask | null>(null);
  const [error, setError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const selectedPlatformInfo = PLATFORMS.find(p => p.id === selectedPlatform)!;

  // [L16] Cleanup polling on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  // Poll import progress
  const pollProgress = useCallback(async (taskId: string) => {
    try {
      const status = await api.getImportStatus(taskId);
      if (!mountedRef.current) return;

      setTask(status);

      if (status.status === 'completed') {
        setIsImporting(false);
        setTimeout(() => {
          if (mountedRef.current) {
            playNext();
            navigate('/player');
          }
        }, 1000);
      } else if (status.status === 'failed') {
        setIsImporting(false);
        setError(status.error || '导入失败');
      } else {
        // Continue polling
        pollTimerRef.current = setTimeout(() => pollProgress(taskId), 500);
      }
    } catch (err) {
      console.error('Failed to poll progress:', err);
    }
  }, [navigate, playNext]);

  // Start import
  const handleImport = async () => {
    if (!url.trim()) {
      setError('请输入歌单链接');
      return;
    }

    setError('');
    setIsImporting(true);

    try {
      const result = await api.importPlaylist(selectedPlatform, url.trim());
      pollProgress(result.taskId);
    } catch (err: unknown) {
      setIsImporting(false);
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || '导入失败，请检查链接是否正确');
    }
  };

  const progressPercent = task && task.total > 0 ? (task.progress / task.total) * 100 : 0;

  return (
    <div className="h-full flex flex-col bg-bg-primary animate-fade-in">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-6 h-12 flex-shrink-0">
        <Link to="/player" className="btn-icon">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-lg font-semibold text-white">导入歌单</span>
        <div className="w-5" /> {/* spacer */}
      </header>

      {/* Content */}
      <div className="flex-1 flex flex-col px-6 overflow-y-auto">
        {/* Title */}
        <div className="mb-8 animate-slide-up">
          <h1 className="text-2xl font-bold text-white mb-2">导入你的歌单</h1>
          <p className="text-sm text-text-secondary">将你的音乐品味蒸馏成AI电台</p>
        </div>

        {/* Platform Selection */}
        <div className="mb-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <p className="text-sm text-text-secondary mb-3">选择音乐平台</p>
          <div className="flex gap-3">
            {PLATFORMS.map(platform => (
              <button
                key={platform.id}
                onClick={() => {
                  setSelectedPlatform(platform.id);
                  setUrl('');
                  setError('');
                }}
                className={`flex-1 py-3 px-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  selectedPlatform === platform.id
                    ? 'bg-accent-primary text-white'
                    : 'bg-bg-hover text-text-secondary hover:bg-bg-divider hover:text-white'
                }`}
              >
                {platform.name}
              </button>
            ))}
          </div>
        </div>

        {/* URL Input */}
        <div className="mb-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <p className="text-sm text-text-secondary mb-3">输入歌单链接</p>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={selectedPlatformInfo.placeholder}
            className="input-field"
            disabled={isImporting}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 flex items-center gap-2 text-accent-danger text-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Import Button */}
        <button
          onClick={handleImport}
          disabled={isImporting || !url.trim()}
          className="btn-primary w-full py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed mb-6 animate-slide-up"
          style={{ animationDelay: '0.3s' }}
        >
          {isImporting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              导入中...
            </span>
          ) : (
            '开始导入'
          )}
        </button>

        {/* Progress Display */}
        {task && (task.status === 'processing' || task.status === 'completed') && (
          <div className="card animate-slide-up">
            <div className="flex items-center gap-3 mb-3">
              {task.status === 'completed' ? (
                <CheckCircle className="w-5 h-5 text-accent-primary" />
              ) : (
                <Music className="w-5 h-5 text-accent-primary animate-pulse" />
              )}
              <span className="text-white text-sm font-medium">
                {task.status === 'completed' ? '导入完成！' : '正在导入你的歌单...'}
              </span>
            </div>

            {task.currentPlaylist && (
              <p className="text-text-secondary text-xs mb-3">
                {task.currentPlaylist} ({task.progress}/{task.total})
              </p>
            )}

            {/* Progress Bar */}
            <div className="w-full h-2 bg-bg-divider rounded-full overflow-hidden">
              <div
                className="h-full bg-accent-primary rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-text-muted text-xs mt-2 text-right">
              {Math.round(progressPercent)}%
            </p>

            {task.status === 'completed' && (
              <p className="text-accent-primary text-xs mt-3 text-center">
                即将跳转到播放器...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <div className="flex items-center justify-center gap-8 px-6 py-3 safe-bottom flex-shrink-0">
        <Link to="/player" className="text-text-muted text-xs hover:text-white transition-colors">
          播放器
        </Link>
        <Link to="/import" className="text-accent-primary text-xs font-medium">
          导入歌单
        </Link>
        <Link to="/settings" className="text-text-muted text-xs hover:text-white transition-colors">
          设置
        </Link>
      </div>
    </div>
  );
}
