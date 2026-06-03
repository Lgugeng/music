import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Volume2, Mic, Zap, Trash2, Save, Check } from 'lucide-react';
import type { AppSettings } from '@shared/types';
import * as api from '../services/api';

interface TTSVoice {
  id: string;
  name: string;
  language: string;
  gender: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({
    voiceId: '苏打',
    voiceName: '苏打 (中文男声)',
    speechRate: 1.0,
    pitch: 0,
    autoPlay: true,
    crossfadeDuration: 3,
  });
  const [voices, setVoices] = useState<TTSVoice[]>([]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cacheCleared, setCacheCleared] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, v] = await Promise.all([api.getSettings(), api.getTTSVoices()]);
      setSettings(s);
      setVoices(v);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.saveSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    try {
      const count = await api.clearTTSCache();
      setCacheCleared(true);
      setTimeout(() => setCacheCleared(false), 2000);
      console.log(`Cleared ${count} TTS cache files`);
    } catch (err) {
      console.error('Failed to clear TTS cache:', err);
    }
  };

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-bg-primary">
        <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Group voices by language
  const chineseVoices = voices.filter(v => v.language === '中文');
  const englishVoices = voices.filter(v => v.language === '英文');
  const otherVoices = voices.filter(v => v.language !== '中文' && v.language !== '英文');

  return (
    <div className="h-full flex flex-col bg-bg-primary animate-fade-in">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 h-12 flex-shrink-0">
        <Link to="/player" className="btn-icon">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-lg font-semibold text-white">设置</span>
        <button onClick={handleSave} className="btn-icon" aria-label="保存" disabled={saving}>
          {saving ? (
            <div className="w-5 h-5 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
          ) : saved ? (
            <Check className="w-5 h-5 text-accent-primary" />
          ) : (
            <Save className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {/* Voice Settings */}
        <div className="mb-8 animate-slide-up">
          <div className="flex items-center gap-2 mb-4">
            <Mic className="w-4 h-4 text-accent-primary" />
            <h2 className="text-base font-semibold text-white">主播声音 (MiMo TTS)</h2>
          </div>

          {chineseVoices.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-text-muted mb-2">中文音色</p>
              <div className="space-y-2">
                {chineseVoices.map(voice => (
                  <button
                    key={voice.id}
                    onClick={() => {
                      updateSetting('voiceId', voice.id);
                      updateSetting('voiceName', `${voice.name} (${voice.gender})`);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200 ${
                      settings.voiceId === voice.id
                        ? 'bg-accent-primary/20 border border-accent-primary'
                        : 'bg-bg-hover border border-transparent hover:bg-bg-divider'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-white">{voice.name}</span>
                      <span className="text-xs text-text-muted">{voice.gender}</span>
                    </div>
                    {settings.voiceId === voice.id && (
                      <div className="w-2 h-2 rounded-full bg-accent-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {englishVoices.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-text-muted mb-2">英文音色</p>
              <div className="space-y-2">
                {englishVoices.map(voice => (
                  <button
                    key={voice.id}
                    onClick={() => {
                      updateSetting('voiceId', voice.id);
                      updateSetting('voiceName', `${voice.name} (${voice.gender})`);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200 ${
                      settings.voiceId === voice.id
                        ? 'bg-accent-primary/20 border border-accent-primary'
                        : 'bg-bg-hover border border-transparent hover:bg-bg-divider'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-white">{voice.name}</span>
                      <span className="text-xs text-text-muted">{voice.gender}</span>
                    </div>
                    {settings.voiceId === voice.id && (
                      <div className="w-2 h-2 rounded-full bg-accent-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {otherVoices.length > 0 && (
            <div>
              <p className="text-xs text-text-muted mb-2">其他音色</p>
              <div className="space-y-2">
                {otherVoices.map(voice => (
                  <button
                    key={voice.id}
                    onClick={() => {
                      updateSetting('voiceId', voice.id);
                      updateSetting('voiceName', voice.name);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200 ${
                      settings.voiceId === voice.id
                        ? 'bg-accent-primary/20 border border-accent-primary'
                        : 'bg-bg-hover border border-transparent hover:bg-bg-divider'
                    }`}
                  >
                    <span className="text-sm text-white">{voice.name}</span>
                    {settings.voiceId === voice.id && (
                      <div className="w-2 h-2 rounded-full bg-accent-primary" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Speech Settings */}
        <div className="mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-2 mb-4">
            <Volume2 className="w-4 h-4 text-accent-primary" />
            <h2 className="text-base font-semibold text-white">语音设置</h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-text-secondary">语速</span>
                <span className="text-sm text-text-muted">{settings.speechRate.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={settings.speechRate}
                onChange={(e) => updateSetting('speechRate', parseFloat(e.target.value))}
                className="w-full h-1 bg-bg-divider rounded-full appearance-none cursor-pointer accent-accent-primary"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-text-secondary">音调</span>
                <span className="text-sm text-text-muted">{settings.pitch > 0 ? '+' : ''}{settings.pitch}</span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={settings.pitch}
                onChange={(e) => updateSetting('pitch', parseInt(e.target.value))}
                className="w-full h-1 bg-bg-divider rounded-full appearance-none cursor-pointer accent-accent-primary"
              />
            </div>
          </div>
        </div>

        {/* Playback Settings */}
        <div className="mb-8 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-accent-primary" />
            <h2 className="text-base font-semibold text-white">播放设置</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-bg-hover rounded-lg">
              <span className="text-sm text-white">自动播放</span>
              <button
                onClick={() => updateSetting('autoPlay', !settings.autoPlay)}
                className={`w-12 h-6 rounded-full transition-colors duration-200 ${
                  settings.autoPlay ? 'bg-accent-primary' : 'bg-bg-divider'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    settings.autoPlay ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="p-3 bg-bg-hover rounded-lg">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-white">交叉淡入淡出</span>
                <span className="text-sm text-text-muted">{settings.crossfadeDuration}秒</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={settings.crossfadeDuration}
                onChange={(e) => updateSetting('crossfadeDuration', parseInt(e.target.value))}
                className="w-full h-1 bg-bg-divider rounded-full appearance-none cursor-pointer accent-accent-primary"
              />
            </div>
          </div>
        </div>

        {/* Cache Management */}
        <div className="mb-8 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-2 mb-4">
            <Trash2 className="w-4 h-4 text-accent-primary" />
            <h2 className="text-base font-semibold text-white">缓存管理</h2>
          </div>
          <button
            onClick={handleClearCache}
            className="w-full flex items-center justify-between p-3 bg-bg-hover rounded-lg hover:bg-bg-divider transition-colors"
          >
            <span className="text-sm text-white">{cacheCleared ? '已清除！' : '清除TTS缓存'}</span>
            {cacheCleared ? (
              <Check className="w-4 h-4 text-accent-primary" />
            ) : (
              <Trash2 className="w-4 h-4 text-text-muted" />
            )}
          </button>
        </div>

        {/* About */}
        <div className="text-center py-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <p className="text-text-muted text-xs">Claudio AI电台 v1.0</p>
          <p className="text-text-muted text-xs mt-1">Powered by MiMo-V2.5 + MiMo-V2.5-TTS</p>
        </div>
      </div>

      {/* Bottom Nav */}
      <div className="flex items-center justify-center gap-8 px-6 py-3 safe-bottom flex-shrink-0">
        <Link to="/player" className="text-text-muted text-xs hover:text-white transition-colors">播放器</Link>
        <Link to="/import" className="text-text-muted text-xs hover:text-white transition-colors">导入歌单</Link>
        <Link to="/settings" className="text-accent-primary text-xs font-medium">设置</Link>
      </div>
    </div>
  );
}
