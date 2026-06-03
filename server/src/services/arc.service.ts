import type { Song, TimePeriod } from '../../../shared/types';

/**
 * 情绪弧线引擎
 *
 * 每场收听 = 开场(1首) + 升温(2-3首) + 高潮(1-2首) + 收尾(1首)
 * AI 根据弧线阶段选择歌曲和调整串词风格
 */

export type ArcPhase = 'opening' | 'warming' | 'climax' | 'closing';

interface ArcState {
  phase: ArcPhase;
  songIndex: number;       // 当前场次第几首歌
  sessionStartTime: number; // 场次开始时间
  recentMoods: string[];    // 最近几首歌的情绪
  energyLevel: number;      // 0-1 能量级别
  theme: string;            // 当前场次主题
}

interface ArcConfig {
  openingSongs: number;   // 开场歌曲数
  warmingSongs: number;   // 升温歌曲数
  climaxSongs: number;    // 高潮歌曲数
  closingSongs: number;   // 收尾歌曲数
}

const DEFAULT_CONFIG: ArcConfig = {
  openingSongs: 1,
  warmingSongs: 2,
  climaxSongs: 2,
  closingSongs: 1,
};

// 弧线阶段对应的情绪权重
const PHASE_MOOD_WEIGHTS: Record<ArcPhase, Record<string, number>> = {
  opening: {
    calm: 1.5, contemplative: 1.3, nostalgic: 1.2,
    happy: 0.8, energetic: 0.5, dramatic: 0.3,
  },
  warming: {
    happy: 1.3, romantic: 1.2, groovy: 1.2, nostalgic: 1.1,
    calm: 0.9, melancholy: 0.8, dramatic: 0.7,
  },
  climax: {
    energetic: 1.5, dramatic: 1.4, inspirational: 1.3, happy: 1.2,
    romantic: 1.1, melancholy: 1.0, calm: 0.5,
  },
  closing: {
    calm: 1.5, melancholy: 1.3, contemplative: 1.3, romantic: 1.2,
    nostalgic: 1.1, happy: 0.7, energetic: 0.4,
  },
};

// 弧线阶段对应的串词风格
const PHASE_INTRO_STYLES: Record<ArcPhase, { style: string; length: string; tone: string }> = {
  opening: {
    style: '温暖的开场白，像和老朋友打招呼，可以聊聊今天的天气或心情',
    length: '较长（300-500字），营造氛围',
    tone: '温和、亲切、略带期待',
  },
  warming: {
    style: '简短的过渡，自然地从上一首歌引出下一首',
    length: '中等（150-250字），轻快节奏',
    tone: '轻松、自然、流畅',
  },
  climax: {
    style: '极简介绍，让歌曲自己说话',
    length: '简短（50-100字），点到为止',
    tone: '简洁、有力、留白',
  },
  closing: {
    style: '温暖的收尾，像和朋友道别，可以总结今天的音乐旅程',
    length: '较长（200-300字），温柔收束',
    tone: '温暖、治愈、略带不舍',
  },
};

export class ArcService {
  private state: ArcState;
  private config: ArcConfig;

  constructor(config: ArcConfig = DEFAULT_CONFIG) {
    this.config = config;
    this.state = this.createInitialState();
  }

  private createInitialState(): ArcState {
    return {
      phase: 'opening',
      songIndex: 0,
      sessionStartTime: Date.now(),
      recentMoods: [],
      energyLevel: 0.3,
      theme: this.generateTheme(),
    };
  }

  private generateTheme(): string {
    const themes = [
      '时光之旅', '城市漫步', '深夜电台', '午后小憩',
      '雨天絮语', '星空下的独白', '回忆长廊', '风中的旋律',
      '温暖的角落', '远方的呼唤',
    ];
    return themes[Math.floor(Math.random() * themes.length)];
  }

  // 获取当前弧线状态
  getState(): ArcState {
    return { ...this.state };
  }

  // 获取当前阶段
  getPhase(): ArcPhase {
    return this.state.phase;
  }

  // 获取当前阶段的串词风格
  getIntroStyle(): { style: string; length: string; tone: string } {
    return PHASE_INTRO_STYLES[this.state.phase];
  }

  // 获取当前阶段的情绪权重（用于选歌）
  getMoodWeights(): Record<string, number> {
    return PHASE_MOOD_WEIGHTS[this.state.phase];
  }

  // 获取弧线进度百分比
  getProgress(): number {
    const totalSongs = this.config.openingSongs + this.config.warmingSongs +
                       this.config.climaxSongs + this.config.closingSongs;
    return Math.min(100, (this.state.songIndex / totalSongs) * 100);
  }

  // 选择下一首歌（基于弧线阶段，优先选择有真实ID的歌曲）
  selectSongForPhase(songs: Song[], playedIds: Set<string>): Song {
    const available = songs.filter(s => !playedIds.has(s.id));
    const pool = available.length > 0 ? available : songs;

    // 优先选择有真实平台ID的歌曲（能获取到真实播放链接）
    const realSongs = pool.filter(s => s.id.startsWith('netease-') || s.id.startsWith('qq-'));
    const selectionPool = realSongs.length > 0 ? realSongs : pool;

    const weights = this.getMoodWeights();
    const scored = selectionPool.map(song => {
      let score = 1.0;
      if (song.mood && weights[song.mood]) {
        score *= weights[song.mood];
      }
      // 能量级别匹配
      const songEnergy = this.getMoodEnergy(song.mood || '');
      const energyDiff = Math.abs(songEnergy - this.state.energyLevel);
      score *= (1 - energyDiff * 0.5);

      // 随机因子
      score *= 0.7 + Math.random() * 0.6;
      return { song, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0].song;
  }

  private getMoodEnergy(mood: string): number {
    const energyMap: Record<string, number> = {
      energetic: 0.9, dramatic: 0.8, happy: 0.7, groovy: 0.7,
      inspirational: 0.6, romantic: 0.5, nostalgic: 0.4,
      contemplative: 0.3, melancholy: 0.2, calm: 0.1,
    };
    return energyMap[mood] || 0.5;
  }

  // 播放一首歌后更新弧线状态
  advance(song: Song): void {
    this.state.songIndex++;
    this.state.recentMoods.push(song.mood || 'unknown');

    // 保持最近5首歌的情绪
    if (this.state.recentMoods.length > 5) {
      this.state.recentMoods.shift();
    }

    // 更新能量级别
    const songEnergy = this.getMoodEnergy(song.mood || '');
    this.state.energyLevel = this.state.energyLevel * 0.6 + songEnergy * 0.4;

    // 更新阶段
    this.updatePhase();
  }

  private updatePhase(): void {
    const idx = this.state.songIndex;
    const { openingSongs, warmingSongs, climaxSongs } = this.config;

    if (idx < openingSongs) {
      this.state.phase = 'opening';
    } else if (idx < openingSongs + warmingSongs) {
      this.state.phase = 'warming';
    } else if (idx < openingSongs + warmingSongs + climaxSongs) {
      this.state.phase = 'climax';
    } else {
      this.state.phase = 'closing';
    }

    // 如果收尾阶段完成，重置弧线开始新场次
    const totalSongs = openingSongs + warmingSongs + climaxSongs + this.config.closingSongs;
    if (idx >= totalSongs) {
      this.reset();
    }
  }

  // 重置弧线（开始新场次）
  reset(): void {
    this.state = this.createInitialState();
  }

  // 生成弧线感知的AI prompt 片段
  getArcPromptContext(): string {
    const phase = this.state.phase;
    const style = PHASE_INTRO_STYLES[phase];
    const progress = this.getProgress();

    return `
【当前收听弧线】
- 阶段：${phase === 'opening' ? '开场' : phase === 'warming' ? '升温' : phase === 'climax' ? '高潮' : '收尾'}（进度 ${Math.round(progress)}%）
- 场次主题：${this.state.theme}
- 能量级别：${Math.round(this.state.energyLevel * 100)}%
- 近期情绪：${this.state.recentMoods.slice(-3).join('、') || '暂无'}

【串词要求】
- 风格：${style.style}
- 长度：${style.length}
- 语气：${style.tone}
${phase === 'opening' ? '- 请用一句问候开场，可以聊聊此刻的感受' : ''}
${phase === 'closing' ? '- 请在最后温暖地总结今天的音乐旅程，像和朋友道别' : ''}
`;
  }

  // 生成过渡语上下文（用于连接上一首和下一首）
  getTransitionContext(prevSong: Song | null, nextSong: Song): string {
    if (!prevSong) return '';

    return `
【过渡要求】
刚刚播放完 ${prevSong.artist} 的《${prevSong.name}》（情绪：${prevSong.mood || '未知'}），
接下来要播放 ${nextSong.artist} 的《${nextSong.name}》（情绪：${nextSong.mood || '未知'}）。
请自然地从上一首歌过渡到下一首，可以：
- 找到两首歌的共同主题或情感连接
- 用一句话串联两首歌的故事
- 语气${this.state.phase === 'climax' ? '简洁有力' : '温和自然'}
`;
  }
}

export const arcService = new ArcService();
