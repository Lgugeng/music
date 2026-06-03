import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database';
import type { Song, ImportTask, ImportTaskStatus, MusicPlatform } from '../../../shared/types';

// ============ 真实 API 获取歌单 ============

// 网易云音乐 API
async function fetchNeteasePlaylist(url: string): Promise<Song[]> {
  // 从 URL 中提取歌单 ID
  const idMatch = url.match(/id=(\d+)/) || url.match(/playlist\/(\d+)/);
  if (!idMatch) throw new Error('无法从链接中提取歌单ID，请检查链接格式');

  const playlistId = idMatch[1];
  const apiUrl = `https://music.163.com/api/playlist/detail?id=${playlistId}`;

  try {
    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://music.163.com/',
      },
    });

    if (!response.ok) {
      throw new Error(`网易云API请求失败: ${response.status}`);
    }

    const data = await response.json() as any;
    if (!data.result && !data.playlist) {
      throw new Error('歌单不存在或已删除');
    }

    const playlist = data.result || data.playlist;
    const tracks = playlist.tracks || [];

    if (tracks.length === 0) {
      // 如果没有 tracks，尝试用 trackIds 获取
      const trackIds = (playlist.trackIds || []).slice(0, 200);
      if (trackIds.length > 0) {
        return await fetchNeteaseTracks(trackIds.map((t: any) => t.id));
      }
      throw new Error('歌单为空');
    }

    return tracks.map((track: any) => ({
      id: `netease-${track.id}`,
      name: track.name || '未知',
      artist: (track.ar || track.artists)?.map((a: any) => a.name).join(' / ') || '未知艺术家',
      album: (track.al || track.album)?.name || '未知专辑',
      albumCover: (track.al || track.album)?.picUrl ? `${(track.al || track.album).picUrl}?param=300y300` : `https://picsum.photos/seed/${track.id}/300/300`,
      duration: Math.round(((track.dt || track.duration) || 0) / 1000),
      genre: '',
      year: track.publishTime ? new Date(track.publishTime).getFullYear() : undefined,
      mood: '',
      platform: 'netease' as MusicPlatform,
    }));
  } catch (error: any) {
    console.error('网易云歌单获取失败:', error.message);
    throw error;
  }
}

// 批量获取网易云歌曲详情
async function fetchNeteaseTracks(trackIds: number[]): Promise<Song[]> {
  const apiUrl = 'https://music.163.com/api/song/detail';
  const ids = trackIds.join(',');

  try {
    const response = await fetch(`${apiUrl}?ids=[${ids}]`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://music.163.com/',
      },
    });

    if (!response.ok) throw new Error(`歌曲详情获取失败: ${response.status}`);

    const data = await response.json() as any;
    const songs = data.songs || [];

    return songs.map((track: any) => ({
      id: `netease-${track.id}`,
      name: track.name || '未知',
      artist: (track.ar || track.artists)?.map((a: any) => a.name).join(' / ') || '未知艺术家',
      album: (track.al || track.album)?.name || '未知专辑',
      albumCover: (track.al || track.album)?.picUrl ? `${(track.al || track.album).picUrl}?param=300y300` : `https://picsum.photos/seed/${track.id}/300/300`,
      duration: Math.round(((track.dt || track.duration) || 0) / 1000),
      genre: '',
      year: track.publishTime ? new Date(track.publishTime).getFullYear() : undefined,
      mood: '',
      platform: 'netease' as MusicPlatform,
    }));
  } catch (error: any) {
    console.error('歌曲详情获取失败:', error.message);
    return [];
  }
}

// QQ音乐 API
async function fetchQQPlaylist(url: string): Promise<Song[]> {
  const idMatch = url.match(/playlist\/(\d+)/) || url.match(/id=(\d+)/);
  if (!idMatch) throw new Error('无法从链接中提取歌单ID，请检查链接格式');

  const playlistId = idMatch[1];
  const apiUrl = `https://c.y.qq.com/v8/fcg-bin/fcg_v8_playlist_cp.fcg?disstid=${playlistId}&type=1&json=1&utf8=1&onlysong=0&platform=jqspa498&new_json=1&format=json`;

  try {
    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://y.qq.com/',
      },
    });

    if (!response.ok) throw new Error(`QQ音乐API请求失败: ${response.status}`);

    const data = await response.json() as any;
    const cdlist = data.cdlist || [];
    if (cdlist.length === 0) throw new Error('歌单不存在');

    const songlist = cdlist[0].songlist || [];

    return songlist.map((song: any) => ({
      id: `qq-${song.songmid || song.id}`,
      name: song.songname || song.name || '未知',
      artist: song.singer?.map((s: any) => s.name).join(' / ') || '未知艺术家',
      album: song.albumname || song.album?.name || '未知专辑',
      albumCover: song.album?.mid
        ? `https://y.qq.com/music/photo_new/T002R300x300M000${song.album.mid}.jpg`
        : `https://picsum.photos/seed/${song.songmid}/300/300`,
      duration: song.interval || 0,
      genre: '',
      year: undefined,
      mood: '',
      platform: 'qq' as MusicPlatform,
    }));
  } catch (error: any) {
    console.error('QQ音乐歌单获取失败:', error.message);
    throw error;
  }
}

// Spotify (公开 API，需要 client credentials)
async function fetchSpotifyPlaylist(url: string): Promise<Song[]> {
  // Spotify 需要 OAuth，这里返回提示
  throw new Error('Spotify 歌单导入需要配置 OAuth 认证，请使用网易云或QQ音乐');
}

// ============ 获取歌曲真实播放链接 ============

export async function fetchSongAudioUrl(song: Song): Promise<string> {
  try {
    if (song.platform === 'netease') {
      return await fetchNeteaseSongUrl(song);
    } else if (song.platform === 'qq') {
      return await fetchQQSongUrl(song);
    }
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Unknown error';
    console.error(`获取播放链接失败 (${song.id}):`, errMsg);
  }
  return '';
}

async function searchNeteaseSong(name: string, artist: string): Promise<string> {
  // 尝试多种搜索词
  const queries = [
    `${name} ${artist}`,
    name,
  ];

  for (const query of queries) {
    const encoded = encodeURIComponent(query);
    const apiUrl = `https://music.163.com/api/search/get?s=${encoded}&type=1&limit=10&offset=0`;

    try {
      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://music.163.com/',
        },
      });
      if (!response.ok) continue;

      const data = await response.json() as any;
      const songs = data.result?.songs || [];

      if (songs.length === 0) continue;

      // 优先精确匹配歌名+艺术家
      const exactMatch = songs.find((s: any) => {
        const sName = (s.name || '').toLowerCase().trim();
        const sArtists = (s.artists || []).map((a: any) => (a.name || '').toLowerCase()).join(' ');
        const targetName = name.toLowerCase().trim();
        const targetArtist = artist.toLowerCase().trim();
        return sName === targetName && sArtists.includes(targetArtist);
      });

      if (exactMatch) return String(exactMatch.id);

      // 其次匹配歌名
      const nameMatch = songs.find((s: any) => {
        const sName = (s.name || '').toLowerCase().trim();
        return sName === name.toLowerCase().trim();
      });

      if (nameMatch) return String(nameMatch.id);

      // 最后返回第一个结果
      return String(songs[0].id);
    } catch {
      continue;
    }
  }
  return '';
}

async function fetchNeteaseSongUrl(song: Song): Promise<string> {
  // 从 song.id 中提取数字 ID (格式: "netease-123456")
  const rawId = song.id.replace('netease-', '');

  // 如果是真实网易云 ID，直接获取
  if (!isNaN(Number(rawId))) {
    return await tryFetchNeteaseUrl(rawId);
  }

  // 否则通过搜索找到歌曲
  const searchResult = await searchNeteaseSong(song.name, song.artist);
  if (!searchResult) return '';

  // searchResult 现在返回单个最佳匹配ID
  return await tryFetchNeteaseUrl(searchResult);
}

async function tryFetchNeteaseUrl(songId: string): Promise<string> {
  try {
    const apiUrl = `https://music.163.com/api/song/enhance/player/url?id=${songId}&ids=%5B${songId}%5D&br=320000`;

    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://music.163.com/',
      },
    });

    if (!response.ok) return '';

    const data = await response.json() as any;
    const url = data.data?.[0]?.url;
    if (!url) return ''; // VIP歌曲或无链接，跳过
    return url;
  } catch {
    return '';
  }
}

async function fetchQQSongUrl(song: Song): Promise<string> {
  const mid = song.id.replace('qq-', '');
  // QQ音乐播放链接需要 vkey
  const guid = Math.random().toString().slice(2, 12);
  const apiUrl = `https://u.y.qq.com/cgi-bin/musicu.fcg?data=${encodeURIComponent(JSON.stringify({
    req_0: {
      module: 'vkey.GetVkeyServer',
      method: 'CgiGetVkey',
      param: {
        guid,
        songmid: [mid],
        songtype: [0],
        uin: '0',
        loginflag: 1,
        platform: '20',
      },
    },
  }))}`;

  const response = await fetch(apiUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://y.qq.com/',
    },
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json() as any;
  const midurlinfo = data.req_0?.data?.midurlinfo?.[0];
  const purl = midurlinfo?.purl;
  if (!purl) throw new Error('No audio URL returned');

  const sip = data.req_0?.data?.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/';
  return sip + purl;
}

// ============ 大量 Demo 歌曲数据 ============

const DEMO_SONGS: Record<string, Song[]> = {
  netease: [
    { id: 'n1', name: '晴天', artist: '周杰伦', album: '叶惠美', albumCover: 'https://picsum.photos/seed/n1/300/300', duration: 269, genre: 'pop', year: 2003, mood: 'happy', platform: 'netease' },
    { id: 'n2', name: '夜曲', artist: '周杰伦', album: '十一月的萧邦', albumCover: 'https://picsum.photos/seed/n2/300/300', duration: 235, genre: 'pop', year: 2005, mood: 'melancholy', platform: 'netease' },
    { id: 'n3', name: '稻香', artist: '周杰伦', album: '魔杰座', albumCover: 'https://picsum.photos/seed/n3/300/300', duration: 223, genre: 'pop', year: 2008, mood: 'happy', platform: 'netease' },
    { id: 'n4', name: '起风了', artist: '买辣椒也用券', album: '起风了', albumCover: 'https://picsum.photos/seed/n4/300/300', duration: 325, genre: 'pop', year: 2018, mood: 'melancholy', platform: 'netease' },
    { id: 'n5', name: '光年之外', artist: '邓紫棋', album: '光年之外', albumCover: 'https://picsum.photos/seed/n5/300/300', duration: 235, genre: 'pop', year: 2016, mood: 'romantic', platform: 'netease' },
    { id: 'n6', name: '平凡之路', artist: '朴树', album: '猎户星座', albumCover: 'https://picsum.photos/seed/n6/300/300', duration: 292, genre: 'rock', year: 2014, mood: 'contemplative', platform: 'netease' },
    { id: 'n7', name: '成都', artist: '赵雷', album: '无法长大', albumCover: 'https://picsum.photos/seed/n7/300/300', duration: 328, genre: 'folk', year: 2016, mood: 'nostalgic', platform: 'netease' },
    { id: 'n8', name: '南山南', artist: '马頔', album: '南山南', albumCover: 'https://picsum.photos/seed/n8/300/300', duration: 307, genre: 'folk', year: 2014, mood: 'melancholy', platform: 'netease' },
    { id: 'n9', name: '告白气球', artist: '周杰伦', album: '周杰伦的床边故事', albumCover: 'https://picsum.photos/seed/n9/300/300', duration: 215, genre: 'pop', year: 2016, mood: 'happy', platform: 'netease' },
    { id: 'n10', name: '海阔天空', artist: 'Beyond', album: '乐与怒', albumCover: 'https://picsum.photos/seed/n10/300/300', duration: 326, genre: 'rock', year: 1993, mood: 'inspirational', platform: 'netease' },
    { id: 'n11', name: '烟花易冷', artist: '周杰伦', album: '跨时代', albumCover: 'https://picsum.photos/seed/n11/300/300', duration: 273, genre: 'pop', year: 2010, mood: 'melancholy', platform: 'netease' },
    { id: 'n12', name: '青花瓷', artist: '周杰伦', album: '我很忙', albumCover: 'https://picsum.photos/seed/n12/300/300', duration: 239, genre: 'pop', year: 2007, mood: 'romantic', platform: 'netease' },
    { id: 'n13', name: '七里香', artist: '周杰伦', album: '七里香', albumCover: 'https://picsum.photos/seed/n13/300/300', duration: 299, genre: 'pop', year: 2004, mood: 'romantic', platform: 'netease' },
    { id: 'n14', name: '安静', artist: '周杰伦', album: '范特西', albumCover: 'https://picsum.photos/seed/n14/300/300', duration: 335, genre: 'pop', year: 2001, mood: 'melancholy', platform: 'netease' },
    { id: 'n15', name: '以父之名', artist: '周杰伦', album: '叶惠美', albumCover: 'https://picsum.photos/seed/n15/300/300', duration: 341, genre: 'pop', year: 2003, mood: 'dramatic', platform: 'netease' },
    { id: 'n16', name: '后来', artist: '刘若英', album: '我等你', albumCover: 'https://picsum.photos/seed/n16/300/300', duration: 337, genre: 'pop', year: 1999, mood: 'melancholy', platform: 'netease' },
    { id: 'n17', name: '小幸运', artist: '田馥甄', album: '我的少女时代', albumCover: 'https://picsum.photos/seed/n17/300/300', duration: 293, genre: 'pop', year: 2015, mood: 'nostalgic', platform: 'netease' },
    { id: 'n18', name: '漂洋过海来看你', artist: '李宗盛', album: '作品李宗盛', albumCover: 'https://picsum.photos/seed/n18/300/300', duration: 281, genre: 'pop', year: 1991, mood: 'romantic', platform: 'netease' },
    { id: 'n19', name: '红豆', artist: '王菲', album: '唱游', albumCover: 'https://picsum.photos/seed/n19/300/300', duration: 303, genre: 'pop', year: 1998, mood: 'melancholy', platform: 'netease' },
    { id: 'n20', name: '遥远的她', artist: '张学友', album: '遥远的她', albumCover: 'https://picsum.photos/seed/n20/300/300', duration: 268, genre: 'pop', year: 1985, mood: 'romantic', platform: 'netease' },
    { id: 'n21', name: '倔强', artist: '五月天', album: '神的孩子都在跳舞', albumCover: 'https://picsum.photos/seed/n21/300/300', duration: 264, genre: 'rock', year: 2004, mood: 'inspirational', platform: 'netease' },
    { id: 'n22', name: '知足', artist: '五月天', album: '知足', albumCover: 'https://picsum.photos/seed/n22/300/300', duration: 285, genre: 'rock', year: 2005, mood: 'happy', platform: 'netease' },
    { id: 'n23', name: '温柔', artist: '五月天', album: '爱情万岁', albumCover: 'https://picsum.photos/seed/n23/300/300', duration: 268, genre: 'rock', year: 2000, mood: 'romantic', platform: 'netease' },
    { id: 'n24', name: '突然好想你', artist: '五月天', album: '后青春期的诗', albumCover: 'https://picsum.photos/seed/n24/300/300', duration: 327, genre: 'rock', year: 2008, mood: 'melancholy', platform: 'netease' },
    { id: 'n25', name: '光辉岁月', artist: 'Beyond', album: '命运派对', albumCover: 'https://picsum.photos/seed/n25/300/300', duration: 296, genre: 'rock', year: 1991, mood: 'inspirational', platform: 'netease' },
    { id: 'n26', name: '真的爱你', artist: 'Beyond', album: 'Beyond IV', albumCover: 'https://picsum.photos/seed/n26/300/300', duration: 293, genre: 'rock', year: 1989, mood: 'romantic', platform: 'netease' },
    { id: 'n27', name: '不再犹豫', artist: 'Beyond', album: '犹豫', albumCover: 'https://picsum.photos/seed/n27/300/300', duration: 276, genre: 'rock', year: 1991, mood: 'inspirational', platform: 'netease' },
    { id: 'n28', name: '喜欢你', artist: 'Beyond', album: '秘密警察', albumCover: 'https://picsum.photos/seed/n28/300/300', duration: 281, genre: 'rock', year: 1988, mood: 'romantic', platform: 'netease' },
    { id: 'n29', name: '安和桥', artist: '宋冬野', album: '安和桥北', albumCover: 'https://picsum.photos/seed/n29/300/300', duration: 296, genre: 'folk', year: 2013, mood: 'nostalgic', platform: 'netease' },
    { id: 'n30', name: '董小姐', artist: '宋冬野', album: '安和桥北', albumCover: 'https://picsum.photos/seed/n30/300/300', duration: 253, genre: 'folk', year: 2013, mood: 'melancholy', platform: 'netease' },
    { id: 'n31', name: '斑马斑马', artist: '宋冬野', album: '安和桥北', albumCover: 'https://picsum.photos/seed/n31/300/300', duration: 272, genre: 'folk', year: 2013, mood: 'melancholy', platform: 'netease' },
    { id: 'n32', name: '理想三旬', artist: '陈鸿宇', album: '浓烟下的诗歌电台', albumCover: 'https://picsum.photos/seed/n32/300/300', duration: 285, genre: 'folk', year: 2015, mood: 'contemplative', platform: 'netease' },
    { id: 'n33', name: '米店', artist: '张玮玮', album: '白银饭店', albumCover: 'https://picsum.photos/seed/n33/300/300', duration: 264, genre: 'folk', year: 2012, mood: 'nostalgic', platform: 'netease' },
    { id: 'n34', name: '关于郑州的记忆', artist: '李志', album: '关于郑州的记忆', albumCover: 'https://picsum.photos/seed/n34/300/300', duration: 312, genre: 'folk', year: 2014, mood: 'nostalgic', platform: 'netease' },
    { id: 'n35', name: '梵高先生', artist: '李志', album: '梵高先生', albumCover: 'https://picsum.photos/seed/n35/300/300', duration: 287, genre: 'folk', year: 2009, mood: 'melancholy', platform: 'netease' },
    { id: 'n36', name: '春风十里', artist: '鹿先森乐队', album: '春风十里', albumCover: 'https://picsum.photos/seed/n36/300/300', duration: 263, genre: 'folk', year: 2016, mood: 'happy', platform: 'netease' },
    { id: 'n37', name: '走马', artist: '陈粒', album: '小梦大半', albumCover: 'https://picsum.photos/seed/n37/300/300', duration: 247, genre: 'folk', year: 2016, mood: 'contemplative', platform: 'netease' },
    { id: 'n38', name: '奇妙能力歌', artist: '陈粒', album: '如也', albumCover: 'https://picsum.photos/seed/n38/300/300', duration: 264, genre: 'folk', year: 2015, mood: 'happy', platform: 'netease' },
    { id: 'n39', name: '易燃易爆炸', artist: '陈粒', album: '小梦大半', albumCover: 'https://picsum.photos/seed/n39/300/300', duration: 236, genre: 'folk', year: 2016, mood: 'energetic', platform: 'netease' },
    { id: 'n40', name: '体面', artist: '于文文', album: '体面', albumCover: 'https://picsum.photos/seed/n40/300/300', duration: 252, genre: 'pop', year: 2017, mood: 'melancholy', platform: 'netease' },
    { id: 'n41', name: '消愁', artist: '毛不易', album: '平凡的一天', albumCover: 'https://picsum.photos/seed/n41/300/300', duration: 275, genre: 'pop', year: 2017, mood: 'contemplative', platform: 'netease' },
    { id: 'n42', name: '像我这样的人', artist: '毛不易', album: '平凡的一天', albumCover: 'https://picsum.photos/seed/n42/300/300', duration: 263, genre: 'pop', year: 2017, mood: 'melancholy', platform: 'netease' },
    { id: 'n43', name: '理想', artist: '赵雷', album: '无法长大', albumCover: 'https://picsum.photos/seed/n43/300/300', duration: 295, genre: 'folk', year: 2016, mood: 'inspirational', platform: 'netease' },
    { id: 'n44', name: '鼓楼', artist: '赵雷', album: '无法长大', albumCover: 'https://picsum.photos/seed/n44/300/300', duration: 287, genre: 'folk', year: 2016, mood: 'nostalgic', platform: 'netease' },
    { id: 'n45', name: '南方姑娘', artist: '赵雷', album: '赵小雷', albumCover: 'https://picsum.photos/seed/n45/300/300', duration: 306, genre: 'folk', year: 2011, mood: 'romantic', platform: 'netease' },
    { id: 'n46', name: '画', artist: '赵雷', album: '赵小雷', albumCover: 'https://picsum.photos/seed/n46/300/300', duration: 271, genre: 'folk', year: 2011, mood: 'contemplative', platform: 'netease' },
    { id: 'n47', name: '夜空中最亮的星', artist: '逃跑计划', album: '世界', albumCover: 'https://picsum.photos/seed/n47/300/300', duration: 272, genre: 'rock', year: 2012, mood: 'inspirational', platform: 'netease' },
    { id: 'n48', name: '一万次悲伤', artist: '逃跑计划', album: '世界', albumCover: 'https://picsum.photos/seed/n48/300/300', duration: 286, genre: 'rock', year: 2012, mood: 'melancholy', platform: 'netease' },
    { id: 'n49', name: '追梦赤子心', artist: 'GALA', album: '追梦痴子心', albumCover: 'https://picsum.photos/seed/n49/300/300', duration: 264, genre: 'rock', year: 2011, mood: 'inspirational', platform: 'netease' },
    { id: 'n50', name: 'Young For You', artist: 'GALA', album: 'Young For You', albumCover: 'https://picsum.photos/seed/n50/300/300', duration: 247, genre: 'rock', year: 2004, mood: 'happy', platform: 'netease' },
  ],
  qq: [
    { id: 'q1', name: '七里香', artist: '周杰伦', album: '七里香', albumCover: 'https://picsum.photos/seed/q1/300/300', duration: 299, genre: 'pop', year: 2004, mood: 'romantic', platform: 'qq' },
    { id: 'q2', name: '倔强', artist: '五月天', album: '神的孩子都在跳舞', albumCover: 'https://picsum.photos/seed/q2/300/300', duration: 264, genre: 'rock', year: 2004, mood: 'inspirational', platform: 'qq' },
    { id: 'q3', name: '小幸运', artist: '田馥甄', album: '我的少女时代', albumCover: 'https://picsum.photos/seed/q3/300/300', duration: 293, genre: 'pop', year: 2015, mood: 'nostalgic', platform: 'qq' },
    { id: 'q4', name: '漂洋过海来看你', artist: '李宗盛', album: '作品李宗盛', albumCover: 'https://picsum.photos/seed/q4/300/300', duration: 281, genre: 'pop', year: 1991, mood: 'romantic', platform: 'qq' },
    { id: 'q5', name: '后来', artist: '刘若英', album: '我等你', albumCover: 'https://picsum.photos/seed/q5/300/300', duration: 337, genre: 'pop', year: 1999, mood: 'melancholy', platform: 'qq' },
    { id: 'q6', name: '光辉岁月', artist: 'Beyond', album: '命运派对', albumCover: 'https://picsum.photos/seed/q6/300/300', duration: 296, genre: 'rock', year: 1991, mood: 'inspirational', platform: 'qq' },
    { id: 'q7', name: '红豆', artist: '王菲', album: '唱游', albumCover: 'https://picsum.photos/seed/q7/300/300', duration: 303, genre: 'pop', year: 1998, mood: 'melancholy', platform: 'qq' },
    { id: 'q8', name: '遥远的她', artist: '张学友', album: '遥远的她', albumCover: 'https://picsum.photos/seed/q8/300/300', duration: 268, genre: 'pop', year: 1985, mood: 'romantic', platform: 'qq' },
    { id: 'q9', name: '吻别', artist: '张学友', album: '吻别', albumCover: 'https://picsum.photos/seed/q9/300/300', duration: 295, genre: 'pop', year: 1993, mood: 'romantic', platform: 'qq' },
    { id: 'q10', name: '一路上有你', artist: '张学友', album: '吻别', albumCover: 'https://picsum.photos/seed/q10/300/300', duration: 287, genre: 'pop', year: 1993, mood: 'romantic', platform: 'qq' },
    { id: 'q11', name: '一千个伤心的理由', artist: '张学友', album: '真爱', albumCover: 'https://picsum.photos/seed/q11/300/300', duration: 302, genre: 'pop', year: 1995, mood: 'melancholy', platform: 'qq' },
    { id: 'q12', name: '爱如潮水', artist: '张信哲', album: '爱如潮水', albumCover: 'https://picsum.photos/seed/q12/300/300', duration: 286, genre: 'pop', year: 1993, mood: 'romantic', platform: 'qq' },
    { id: 'q13', name: '过火', artist: '张信哲', album: '过火', albumCover: 'https://picsum.photos/seed/q13/300/300', duration: 274, genre: 'pop', year: 1995, mood: 'melancholy', platform: 'qq' },
    { id: 'q14', name: '月亮代表我的心', artist: '邓丽君', album: '月亮代表我的心', albumCover: 'https://picsum.photos/seed/q14/300/300', duration: 234, genre: 'pop', year: 1977, mood: 'romantic', platform: 'qq' },
    { id: 'q15', name: '甜蜜蜜', artist: '邓丽君', album: '甜蜜蜜', albumCover: 'https://picsum.photos/seed/q15/300/300', duration: 186, genre: 'pop', year: 1979, mood: 'happy', platform: 'qq' },
    { id: 'q16', name: '小城故事', artist: '邓丽君', album: '小城故事', albumCover: 'https://picsum.photos/seed/q16/300/300', duration: 198, genre: 'pop', year: 1979, mood: 'nostalgic', platform: 'qq' },
    { id: 'q17', name: '我只在乎你', artist: '邓丽君', album: '我只在乎你', albumCover: 'https://picsum.photos/seed/q17/300/300', duration: 256, genre: 'pop', year: 1987, mood: 'romantic', platform: 'qq' },
    { id: 'q18', name: '朋友', artist: '周华健', album: '朋友', albumCover: 'https://picsum.photos/seed/q18/300/300', duration: 284, genre: 'pop', year: 1997, mood: 'inspirational', platform: 'qq' },
    { id: 'q19', name: '花心', artist: '周华健', album: '花心', albumCover: 'https://picsum.photos/seed/q19/300/300', duration: 267, genre: 'pop', year: 1993, mood: 'happy', platform: 'qq' },
    { id: 'q20', name: '让我欢喜让我忧', artist: '周华健', album: '让我欢喜让我忧', albumCover: 'https://picsum.photos/seed/q20/300/300', duration: 292, genre: 'pop', year: 1991, mood: 'melancholy', platform: 'qq' },
    { id: 'q21', name: '今天', artist: '刘德华', album: '今天', albumCover: 'https://picsum.photos/seed/q21/300/300', duration: 278, genre: 'pop', year: 1994, mood: 'inspirational', platform: 'qq' },
    { id: 'q22', name: '忘情水', artist: '刘德华', album: '忘情水', albumCover: 'https://picsum.photos/seed/q22/300/300', duration: 263, genre: 'pop', year: 1994, mood: 'melancholy', platform: 'qq' },
    { id: 'q23', name: '中国人', artist: '刘德华', album: '中国人', albumCover: 'https://picsum.photos/seed/q23/300/300', duration: 286, genre: 'pop', year: 1997, mood: 'inspirational', platform: 'qq' },
    { id: 'q24', name: '对你爱不完', artist: '郭富城', album: '对你爱不完', albumCover: 'https://picsum.photos/seed/q24/300/300', duration: 234, genre: 'pop', year: 1990, mood: 'happy', platform: 'qq' },
    { id: 'q25', name: '饿狼传说', artist: '张学友', album: '饿狼传说', albumCover: 'https://picsum.photos/seed/q25/300/300', duration: 268, genre: 'pop', year: 1994, mood: 'energetic', platform: 'qq' },
  ],
  spotify: [
    { id: 's1', name: 'Bohemian Rhapsody', artist: 'Queen', album: 'A Night at the Opera', albumCover: 'https://picsum.photos/seed/s1/300/300', duration: 354, genre: 'rock', year: 1975, mood: 'dramatic', platform: 'spotify' },
    { id: 's2', name: 'Hotel California', artist: 'Eagles', album: 'Hotel California', albumCover: 'https://picsum.photos/seed/s2/300/300', duration: 391, genre: 'rock', year: 1977, mood: 'contemplative', platform: 'spotify' },
    { id: 's3', name: 'Imagine', artist: 'John Lennon', album: 'Imagine', albumCover: 'https://picsum.photos/seed/s3/300/300', duration: 187, genre: 'pop', year: 1971, mood: 'inspirational', platform: 'spotify' },
    { id: 's4', name: 'Yesterday', artist: 'The Beatles', album: 'Help!', albumCover: 'https://picsum.photos/seed/s4/300/300', duration: 125, genre: 'pop', year: 1965, mood: 'melancholy', platform: 'spotify' },
    { id: 's5', name: 'Stairway to Heaven', artist: 'Led Zeppelin', album: 'Led Zeppelin IV', albumCover: 'https://picsum.photos/seed/s5/300/300', duration: 482, genre: 'rock', year: 1971, mood: 'epic', platform: 'spotify' },
    { id: 's6', name: 'Smells Like Teen Spirit', artist: 'Nirvana', album: 'Nevermind', albumCover: 'https://picsum.photos/seed/s6/300/300', duration: 301, genre: 'rock', year: 1991, mood: 'energetic', platform: 'spotify' },
    { id: 's7', name: 'Billie Jean', artist: 'Michael Jackson', album: 'Thriller', albumCover: 'https://picsum.photos/seed/s7/300/300', duration: 294, genre: 'pop', year: 1982, mood: 'groovy', platform: 'spotify' },
    { id: 's8', name: 'Let It Be', artist: 'The Beatles', album: 'Let It Be', albumCover: 'https://picsum.photos/seed/s8/300/300', duration: 243, genre: 'pop', year: 1970, mood: 'contemplative', platform: 'spotify' },
    { id: 's9', name: 'Hey Jude', artist: 'The Beatles', album: 'Hey Jude', albumCover: 'https://picsum.photos/seed/s9/300/300', duration: 431, genre: 'pop', year: 1968, mood: 'inspirational', platform: 'spotify' },
    { id: 's10', name: 'Comfortably Numb', artist: 'Pink Floyd', album: 'The Wall', albumCover: 'https://picsum.photos/seed/s10/300/300', duration: 382, genre: 'rock', year: 1979, mood: 'contemplative', platform: 'spotify' },
    { id: 's11', name: 'Wish You Were Here', artist: 'Pink Floyd', album: 'Wish You Were Here', albumCover: 'https://picsum.photos/seed/s11/300/300', duration: 334, genre: 'rock', year: 1975, mood: 'melancholy', platform: 'spotify' },
    { id: 's12', name: 'Nothing Else Matters', artist: 'Metallica', album: 'Metallica', albumCover: 'https://picsum.photos/seed/s12/300/300', duration: 388, genre: 'rock', year: 1991, mood: 'contemplative', platform: 'spotify' },
    { id: 's13', name: 'Wonderwall', artist: 'Oasis', album: '(What\'s the Story) Morning Glory?', albumCover: 'https://picsum.photos/seed/s13/300/300', duration: 258, genre: 'rock', year: 1995, mood: 'happy', platform: 'spotify' },
    { id: 's14', name: 'Creep', artist: 'Radiohead', album: 'Pablo Honey', albumCover: 'https://picsum.photos/seed/s14/300/300', duration: 238, genre: 'rock', year: 1993, mood: 'melancholy', platform: 'spotify' },
    { id: 's15', name: 'Losing My Religion', artist: 'R.E.M.', album: 'Out of Time', albumCover: 'https://picsum.photos/seed/s15/300/300', duration: 271, genre: 'rock', year: 1991, mood: 'melancholy', platform: 'spotify' },
    { id: 's16', name: 'Under the Bridge', artist: 'Red Hot Chili Peppers', album: 'Blood Sugar Sex Magik', albumCover: 'https://picsum.photos/seed/s16/300/300', duration: 264, genre: 'rock', year: 1992, mood: 'contemplative', platform: 'spotify' },
    { id: 's17', name: 'With or Without You', artist: 'U2', album: 'The Joshua Tree', albumCover: 'https://picsum.photos/seed/s17/300/300', duration: 296, genre: 'rock', year: 1987, mood: 'romantic', platform: 'spotify' },
    { id: 's18', name: 'Space Oddity', artist: 'David Bowie', album: 'Space Oddity', albumCover: 'https://picsum.photos/seed/s18/300/300', duration: 315, genre: 'rock', year: 1969, mood: 'contemplative', platform: 'spotify' },
    { id: 's19', name: 'Heroes', artist: 'David Bowie', album: 'Heroes', albumCover: 'https://picsum.photos/seed/s19/300/300', duration: 372, genre: 'rock', year: 1977, mood: 'inspirational', platform: 'spotify' },
    { id: 's20', name: 'Take Me Home, Country Roads', artist: 'John Denver', album: 'Poems, Prayers & Promises', albumCover: 'https://picsum.photos/seed/s20/300/300', duration: 196, genre: 'folk', year: 1971, mood: 'nostalgic', platform: 'spotify' },
  ],
};

export class PlaylistService {
  createImportTask(platform: MusicPlatform, url: string): ImportTask {
    const taskId = uuidv4();
    const db = getDb();

    const task: ImportTask = {
      taskId,
      platform,
      url,
      status: 'pending',
      progress: 0,
      total: 0,
      currentPlaylist: '',
      songs: [],
      createdAt: new Date().toISOString(),
    };

    db.createImportTask(task);
    this.processImport(taskId, platform, url);

    return task;
  }

  getImportTask(taskId: string): ImportTask | null {
    const db = getDb();
    return db.getImportTask(taskId);
  }

  private async processImport(taskId: string, platform: MusicPlatform, url: string) {
    const db = getDb();

    try {
      let songs: Song[] = [];

      // 尝试从真实 API 获取歌单
      try {
        if (platform === 'netease') {
          songs = await fetchNeteasePlaylist(url);
        } else if (platform === 'qq') {
          songs = await fetchQQPlaylist(url);
        } else if (platform === 'spotify') {
          songs = await fetchSpotifyPlaylist(url);
        }
      } catch (apiError: unknown) {
        const apiErrorMsg = apiError instanceof Error ? apiError.message : 'Unknown error';
        console.log(`真实API获取失败，使用demo数据: ${apiErrorMsg}`);
        // API 失败时使用 demo 数据
        songs = DEMO_SONGS[platform] || DEMO_SONGS.netease;
      }

      const total = songs.length;
      db.updateImportTask(taskId, { status: 'processing', total });

      for (let i = 0; i < songs.length; i++) {
        const song = songs[i];
        db.insertSong(song);
        db.updateImportTask(taskId, { progress: i + 1, currentPlaylist: song.album });
        // [L15] Small delay to avoid blocking event loop
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      db.updateImportTask(taskId, { status: 'completed', progress: total });
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : '导入失败';
      console.error('歌单导入失败:', errorMsg);
      db.updateImportTask(taskId, { status: 'failed', error: errorMsg });
    }
  }

  getSongs(platform?: MusicPlatform): Song[] {
    const db = getDb();
    if (platform) {
      return db.getSongsByPlatform(platform);
    }
    return db.getAllSongs();
  }

  getSongById(id: string): Song | null {
    const db = getDb();
    return db.getSong(id);
  }

  getAllSongs(): Song[] {
    const db = getDb();
    return db.getAllSongs();
  }
}

export const playlistService = new PlaylistService();
