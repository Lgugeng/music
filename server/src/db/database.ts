import fs from 'fs';
import path from 'path';
import type { Song, ImportTask } from '../../../shared/types';

// Simple in-memory store with JSON file persistence
const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'claudio-db.json');
const DB_TEMP_FILE = path.join(DATA_DIR, 'claudio-db.json.tmp');

interface Store {
  users: Record<string, { id: string; settings: string; createdAt: string; updatedAt: string }>;
  songs: Record<string, Song>;
  playlists: Record<string, { id: string; name: string; platform: string; url: string; createdAt: string }>;
  playlistSongs: Record<string, { playlistId: string; songId: string; position: number }[]>;
  playHistory: { userId: string; songId: string; playedAt: string }[];
  likedSongs: { userId: string; songId: string; likedAt: string }[];
  importTasks: Record<string, ImportTask>;
  songIntroductions: Record<string, { songId: string; text: string; generatedAt: string }>;
}

const defaultStore: Store = {
  users: {},
  songs: {},
  playlists: {},
  playlistSongs: {},
  playHistory: [],
  likedSongs: [],
  importTasks: {},
  songIntroductions: {},
};

let store: Store = { ...defaultStore };

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore() {
  try {
    ensureDataDir();
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      store = JSON.parse(data);
    }
  } catch (err) {
    // [L18] Log parse errors instead of silently discarding
    console.error('Failed to load database, resetting to defaults:', err);
    // Backup corrupted file
    if (fs.existsSync(DB_FILE)) {
      try {
        const backupPath = DB_FILE + `.corrupt-${Date.now()}.bak`;
        fs.copyFileSync(DB_FILE, backupPath);
        console.error(`Corrupted database backed up to: ${backupPath}`);
      } catch (backupErr) {
        console.error('Failed to backup corrupted database:', backupErr);
      }
    }
    store = { ...defaultStore };
  }
}

// [H3] Atomic write: write to temp file then rename
function saveStore() {
  try {
    ensureDataDir();
    const data = JSON.stringify(store, null, 2);
    fs.writeFileSync(DB_TEMP_FILE, data, 'utf-8');
    fs.renameSync(DB_TEMP_FILE, DB_FILE);
  } catch (err) {
    console.error('Failed to save database:', err);
  }
}

// Initialize on module load
loadStore();

export function getDb() {
  return {
    // Users
    getUser(id: string) {
      return store.users[id] || null;
    },
    upsertUser(id: string, settings: string) {
      const now = new Date().toISOString();
      if (store.users[id]) {
        store.users[id].settings = settings;
        store.users[id].updatedAt = now;
      } else {
        store.users[id] = { id, settings, createdAt: now, updatedAt: now };
      }
      saveStore();
      return store.users[id];
    },

    // Songs
    getSong(id: string): Song | null {
      return store.songs[id] || null;
    },
    insertSong(song: Song) {
      if (!store.songs[song.id]) {
        store.songs[song.id] = song;
        saveStore();
      }
    },
    getAllSongs(): Song[] {
      return Object.values(store.songs);
    },
    getSongsByPlatform(platform: string): Song[] {
      return Object.values(store.songs).filter((s) => s.platform === platform);
    },

    // Import Tasks
    getImportTask(taskId: string): ImportTask | null {
      return store.importTasks[taskId] || null;
    },
    createImportTask(task: ImportTask) {
      store.importTasks[task.taskId] = task;
      saveStore();
    },
    updateImportTask(taskId: string, updates: Partial<ImportTask>) {
      if (store.importTasks[taskId]) {
        Object.assign(store.importTasks[taskId], updates);
        saveStore();
      }
    },

    // Play History
    addPlayHistory(userId: string, songId: string) {
      store.playHistory.push({ userId, songId, playedAt: new Date().toISOString() });
      // Keep only last 1000 entries
      if (store.playHistory.length > 1000) {
        store.playHistory = store.playHistory.slice(-1000);
      }
      saveStore();
    },
    getPlayHistory(userId: string, limit = 50): Song[] {
      return store.playHistory
        .filter(h => h.userId === userId)
        .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime())
        .slice(0, limit)
        .map(h => store.songs[h.songId])
        .filter(Boolean);
    },

    // Song Introductions
    getSongIntroduction(songId: string) {
      return store.songIntroductions[songId] || null;
    },
    saveSongIntroduction(songId: string, text: string) {
      store.songIntroductions[songId] = { songId, text, generatedAt: new Date().toISOString() };
      saveStore();
    },

    // Liked Songs
    likeSong(userId: string, songId: string) {
      if (!store.likedSongs) store.likedSongs = [];
      const existing = store.likedSongs.find(l => l.userId === userId && l.songId === songId);
      if (!existing) {
        store.likedSongs.push({ userId, songId, likedAt: new Date().toISOString() });
        saveStore();
      }
    },
    unlikeSong(userId: string, songId: string) {
      if (!store.likedSongs) store.likedSongs = [];
      store.likedSongs = store.likedSongs.filter(l => !(l.userId === userId && l.songId === songId));
      saveStore();
    },
    isLiked(userId: string, songId: string): boolean {
      if (!store.likedSongs) return false;
      return store.likedSongs.some(l => l.userId === userId && l.songId === songId);
    },
    getLikedSongs(userId: string): Song[] {
      if (!store.likedSongs) return [];
      return store.likedSongs
        .filter(l => l.userId === userId)
        .sort((a, b) => new Date(b.likedAt).getTime() - new Date(a.likedAt).getTime())
        .map(l => store.songs[l.songId])
        .filter(Boolean);
    },

    // TTS Cache Management
    clearTTSCache(): number {
      const audioDir = path.join(DATA_DIR, 'audio');
      if (!fs.existsSync(audioDir)) return 0;
      const files = fs.readdirSync(audioDir);
      let count = 0;
      for (const file of files) {
        if (file.startsWith('tts-') && file.endsWith('.wav')) {
          try {
            fs.unlinkSync(path.join(audioDir, file));
            count++;
          } catch (err) {
            console.error(`Failed to delete TTS cache file ${file}:`, err);
          }
        }
      }
      return count;
    },
  };
}

export function closeDb() {
  saveStore();
}
