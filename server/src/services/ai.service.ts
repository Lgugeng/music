import { getDb } from '../db/database';
import type { Song, TimePeriod, MusicTasteProfile } from '../../../shared/types';

interface LLMResponse {
  choices?: Array<{
    message?: {
      content?: string;
      reasoning_content?: string;
    };
  }>;
}

const LLM_API_URL = process.env.MIMO_LLM_URL || 'https://token-plan-cn.xiaomimimo.com/v1/chat/completions';
const LLM_MODEL = process.env.MIMO_LLM_MODEL || 'mimo-v2.5';

export class AiService {
  getTimePeriod(): TimePeriod {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    if (hour >= 18 && hour < 24) return 'evening';
    return 'night';
  }

  getTimeGreeting(): string {
    const period = this.getTimePeriod();
    const greetings: Record<TimePeriod, string[]> = {
      morning: [
        '早安，新的一天开始了，让音乐唤醒你的耳朵。',
        '早上好，今天的阳光和音乐都很配。',
        '清晨的空气里，总有一首歌在等你。',
      ],
      afternoon: [
        '下午好，工作间隙，让音乐给你充充电。',
        '午后的时光，适合听一些轻松的旋律。',
        '下午好，让音乐陪你度过这段时光。',
      ],
      evening: [
        '晚上好，夜幕降临，让音乐陪你放松心情。',
        '夜色很美，音乐很暖。',
        '晚上好，今天辛苦了，让音乐治愈你。',
      ],
      night: [
        '夜深了，让轻柔的音乐陪你入眠。',
        '深夜的电台，只为你而播。',
        '夜深人静，最适合听一些安静的歌。',
      ],
    };
    const list = greetings[period];
    return list[Math.floor(Math.random() * list.length)];
  }

  // Call MiMo LLM via OpenAI-compatible API
  private async callLLM(prompt: string, maxTokens: number = 300): Promise<string> {
    const apiKey = process.env.MIMO_API_KEY;
    if (!apiKey) {
      return '';
    }

    try {
      const response = await fetch(LLM_API_URL, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: LLM_MODEL,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: maxTokens,
          temperature: 0.8,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`LLM API error ${response.status}: ${errText}`);
        return '';
      }

      const data = await response.json() as LLMResponse;
      const content = data.choices?.[0]?.message?.content || '';
      const reasoning = data.choices?.[0]?.message?.reasoning_content || '';
      console.log(`LLM response: content length=${content.length}, reasoning length=${reasoning.length}`);
      if (!content && reasoning) {
        // For reasoning models, if content is empty but reasoning exists, use reasoning
        console.log('Using reasoning_content as fallback');
        return reasoning.slice(0, 500);
      }
      return content;
    } catch (error) {
      console.error('LLM call failed:', error);
      return '';
    }
  }

  async generateSongIntroduction(song: Song, tasteProfile?: MusicTasteProfile | null, arcContext?: string): Promise<string> {
    const db = getDb();

    // 有弧线上下文时不使用缓存（每次串词不同）
    if (!arcContext) {
      const cached = db.getSongIntroduction(song.id);
      if (cached) return cached.text;
    }

    const period = this.getTimePeriod();
    const periodName = period === 'morning' ? '早晨' : period === 'afternoon' ? '下午' : period === 'evening' ? '晚上' : '深夜';

    const profileContext = tasteProfile
      ? `用户的音乐品味：偏好风格 ${tasteProfile.preferredGenres.map(g => g.genre).join('、')}，喜欢的艺术家包括 ${tasteProfile.favoriteArtists.slice(0, 5).join('、')}。`
      : '';

    const prompt = `你是一位温暖、磁性、有文化底蕴的AI电台主播，名叫Claudio。现在是${periodName}时段。

${profileContext}
${arcContext || ''}

接下来要播放的歌曲是：
- 歌名：${song.name}
- 艺术家：${song.artist}
- 专辑：${song.album}
- 风格：${song.genre || '未知'}
- 年代：${song.year || '未知'}

请为这首歌写一段电台主播风格的介绍，要求：
1. 根据【串词要求】调整你的风格、长度和语气
2. 如果有【过渡要求】，请自然地从上一首歌过渡到这一首
3. 可以分享这首歌的故事、创作背景、艺术家的经历
4. 与当前时间段和弧线阶段的氛围相匹配
5. 不要使用"听众朋友们"等传统电台用语
6. 直接输出介绍文字，不要有前缀或后缀`;

    const text = await this.callLLM(prompt, 2000);

    if (text) {
      db.saveSongIntroduction(song.id, text);
      return text;
    }

    // Fallback
    const fallback = `${song.artist}的《${song.name}》，来自专辑《${song.album}》。让我们一起聆听这首${song.year ? song.year + '年的' : ''}${song.genre || ''}佳作。`;
    db.saveSongIntroduction(song.id, fallback);
    return fallback;
  }

  async generateTransition(fromSong: Song, toSong: Song): Promise<string> {
    const prompt = `你是一位AI电台主播Claudio。刚刚播放完${fromSong.artist}的《${fromSong.name}》，接下来要播放${toSong.artist}的《${toSong.name}》。请写一句简短的过渡语（20-40字），自然地从上一首歌过渡到下一首。语气温和文艺。直接输出过渡语。`;

    const text = await this.callLLM(prompt, 100);
    return text || '';
  }

  async analyzeTasteProfile(songs: Song[]): Promise<MusicTasteProfile> {
    const songList = songs.slice(0, 50).map(s => `${s.name} - ${s.artist} (${s.genre || 'unknown'}, ${s.year || 'unknown'})`).join('\n');

    const prompt = `分析以下音乐列表，提取用户的音乐品味特征。请以JSON格式返回结果。

歌曲列表：
${songList}

请返回以下JSON格式（不要包含其他文字）：
{
  "preferredGenres": [{"genre": "风格名", "weight": 0.1-1.0}],
  "preferredDecades": [{"decade": "年代", "weight": 0.1-1.0}],
  "favoriteArtists": ["艺术家名"],
  "moodDistribution": [{"mood": "情绪", "weight": 0.1-1.0}],
  "dislikedGenres": [],
  "personality": "用一段话描述这个人的音乐品味人格"
}`;

    const text = await this.callLLM(prompt, 1000);

    if (text) {
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        console.error('Failed to parse taste profile JSON:', e);
      }
    }

    return this.getDefaultProfile(songs);
  }

  private getDefaultProfile(songs: Song[]): MusicTasteProfile {
    return {
      preferredGenres: [{ genre: 'pop', weight: 0.5 }, { genre: 'rock', weight: 0.3 }],
      preferredDecades: [{ decade: '2010s', weight: 0.4 }, { decade: '2000s', weight: 0.3 }],
      favoriteArtists: [...new Set(songs.slice(0, 5).map(s => s.artist))],
      moodDistribution: [{ mood: 'happy', weight: 0.3 }, { mood: 'melancholy', weight: 0.3 }],
      dislikedGenres: [],
      personality: '一个热爱音乐、品味多元的听众',
    };
  }
}

export const aiService = new AiService();
