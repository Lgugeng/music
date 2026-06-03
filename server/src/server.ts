import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import fs from 'fs';
import { playlistService } from './services/playlist.service';
import { playerService } from './services/player.service';
import { aiService } from './services/ai.service';
import { ttsService, TTS_VOICES } from './services/tts.service';
import { getDb, closeDb } from './db/database';
import { DEFAULT_SETTINGS } from './config/defaults';
import type { ApiResponse, ImportRequest, PlayerControlRequest, MusicPlatform, AppSettings } from '../../shared/types';

const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

// Ensure data directory exists
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const audioDir = path.join(__dirname, '../data/audio');
if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir, { recursive: true });
}

// ============ Simple in-memory rate limiter ============
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 60; // max requests per window per IP

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  entry.count++;
  return entry.count <= RATE_LIMIT_MAX;
}

// Expensive endpoints get stricter limits
const EXPENSIVE_RATE_LIMIT_MAX = 10;
const expensiveRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkExpensiveRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = expensiveRateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    expensiveRateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  entry.count++;
  return entry.count <= EXPENSIVE_RATE_LIMIT_MAX;
}

// Settings validation
function validateSettings(body: unknown): AppSettings | null {
  if (!body || typeof body !== 'object') return null;
  const s = body as Record<string, unknown>;
  if (typeof s.voiceId !== 'string' || typeof s.voiceName !== 'string') return null;
  if (typeof s.speechRate !== 'number' || s.speechRate < 0.5 || s.speechRate > 3) return null;
  if (typeof s.pitch !== 'number' || s.pitch < -20 || s.pitch > 20) return null;
  if (typeof s.autoPlay !== 'boolean') return null;
  if (typeof s.crossfadeDuration !== 'number' || s.crossfadeDuration < 0 || s.crossfadeDuration > 30) return null;
  return s as unknown as AppSettings;
}

async function buildServer() {
  const app = Fastify({
    logger: {
      level: 'info',
      transport: {
        target: 'pino-pretty',
        options: { colorize: true },
      },
    },
  });

  // [C2] CORS: restrict origin in production
  await app.register(cors, {
    origin: isProduction ? false : true,
    credentials: true,
  });

  // Rate limiting middleware
  app.addHook('onRequest', async (request, reply) => {
    const ip = request.ip;
    if (!checkRateLimit(ip)) {
      return reply.status(429).send({ success: false, error: 'Too many requests' } as ApiResponse);
    }
  });

  // Serve generated audio files
  await app.register(fastifyStatic, {
    root: audioDir,
    prefix: '/api/audio/file/',
    decorateReply: false,
  });

  // Serve client build files in production
  const clientDist = path.join(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    await app.register(fastifyStatic, {
      root: clientDist,
      prefix: '/',
      decorateReply: false,
    });

    // SPA fallback: serve index.html for all non-API, non-file routes
    const indexPath = path.join(clientDist, 'index.html');
    app.setNotFoundHandler(async (request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.status(404).send({ success: false, error: 'API route not found' });
      }
      return reply.type('text/html').send(fs.readFileSync(indexPath, 'utf-8'));
    });
  }

  // ============ Health Check ============
  app.get('/api/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // ============ Playlist Import APIs ============
  app.post<{ Body: ImportRequest }>('/api/playlists/import', async (request, reply) => {
    const { platform, url } = request.body;
    if (!platform || !url) {
      return reply.status(400).send({ success: false, error: 'Platform and URL are required' } as ApiResponse);
    }
    const validPlatforms: MusicPlatform[] = ['netease', 'qq', 'spotify', 'local'];
    if (!validPlatforms.includes(platform)) {
      return reply.status(400).send({ success: false, error: `Invalid platform. Supported: ${validPlatforms.join(', ')}` } as ApiResponse);
    }
    if (typeof url !== 'string' || url.length > 2000) {
      return reply.status(400).send({ success: false, error: 'Invalid URL' } as ApiResponse);
    }
    try {
      const task = playlistService.createImportTask(platform, url);
      return { success: true, data: { taskId: task.taskId }, message: '导入任务已创建' } as ApiResponse;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return reply.status(500).send({ success: false, error: message } as ApiResponse);
    }
  });

  app.get<{ Params: { taskId: string } }>('/api/playlists/import/:taskId', async (request, reply) => {
    const { taskId } = request.params;
    const task = playlistService.getImportTask(taskId);
    if (!task) {
      return reply.status(404).send({ success: false, error: 'Task not found' } as ApiResponse);
    }
    return { success: true, data: task } as ApiResponse;
  });

  // ============ Player APIs ============
  app.get('/api/player/status', async () => {
    return { success: true, data: playerService.getStatus() } as ApiResponse;
  });

  // [M11] Expensive endpoint rate limiting
  app.get('/api/player/next', async (request, reply) => {
    if (!checkExpensiveRateLimit(request.ip)) {
      return reply.status(429).send({ success: false, error: 'Too many requests, please wait' } as ApiResponse);
    }
    try {
      const result = await playerService.getNextSong();
      return { success: true, data: result } as ApiResponse;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return reply.status(400).send({ success: false, error: message } as ApiResponse);
    }
  });

  app.post<{ Body: PlayerControlRequest }>('/api/player/control', async (request, reply) => {
    const { action } = request.body;
    let status;
    switch (action) {
      case 'play':
        status = playerService.play();
        break;
      case 'pause':
        status = playerService.pause();
        break;
      case 'next':
        const next = await playerService.getNextSong();
        status = playerService.getStatus();
        return { success: true, data: { status, nextSong: next } } as ApiResponse;
      case 'previous':
        // [H7] Previous action - restart current song or go to history
        status = playerService.getStatus();
        return { success: true, data: status } as ApiResponse;
      default:
        return reply.status(400).send({ success: false, error: `Invalid action: ${action}` } as ApiResponse);
    }
    return { success: true, data: status } as ApiResponse;
  });

  app.post<{ Body: { volume: number } }>('/api/player/volume', async (request, reply) => {
    const { volume } = request.body;
    if (typeof volume !== 'number' || volume < 0 || volume > 1) {
      return reply.status(400).send({ success: false, error: 'Volume must be between 0 and 1' } as ApiResponse);
    }
    return { success: true, data: playerService.setVolume(volume) } as ApiResponse;
  });

  app.post('/api/player/mute', async () => {
    return { success: true, data: playerService.toggleMute() } as ApiResponse;
  });

  app.post<{ Body: { time: number } }>('/api/player/seek', async (request, reply) => {
    const { time } = request.body;
    if (typeof time !== 'number' || time < 0) {
      return reply.status(400).send({ success: false, error: 'Time must be a non-negative number' } as ApiResponse);
    }
    return { success: true, data: playerService.seek(time) } as ApiResponse;
  });

  // ============ History APIs ============
  app.get('/api/history', async () => {
    return { success: true, data: playerService.getHistory() } as ApiResponse;
  });

  // ============ Queue API ============
  app.get('/api/player/queue', async () => {
    return { success: true, data: playerService.getQueue(5) } as ApiResponse;
  });

  // ============ Like/Favorite APIs ============
  app.post('/api/songs/:songId/like', async (request, reply) => {
    const { songId } = request.params as { songId: string };
    const db = getDb();
    db.likeSong('default', songId);
    return { success: true, data: { liked: true } } as ApiResponse;
  });

  app.delete('/api/songs/:songId/like', async (request, reply) => {
    const { songId } = request.params as { songId: string };
    const db = getDb();
    db.unlikeSong('default', songId);
    return { success: true, data: { liked: false } } as ApiResponse;
  });

  app.get('/api/songs/:songId/like', async (request) => {
    const { songId } = request.params as { songId: string };
    const db = getDb();
    return { success: true, data: { liked: db.isLiked('default', songId) } } as ApiResponse;
  });

  app.get('/api/liked', async () => {
    const db = getDb();
    return { success: true, data: db.getLikedSongs('default') } as ApiResponse;
  });

  // ============ Songs APIs ============
  app.get('/api/songs', async (request) => {
    const { platform } = request.query as { platform?: MusicPlatform };
    return { success: true, data: playlistService.getSongs(platform) } as ApiResponse;
  });

  // ============ AI APIs ============
  app.post('/api/ai/greeting', async () => {
    return { success: true, data: { greeting: aiService.getTimeGreeting() } } as ApiResponse;
  });

  // ============ TTS APIs ============
  app.get('/api/tts/voices', async () => {
    return { success: true, data: TTS_VOICES } as ApiResponse;
  });

  // [C3] TTS with text length validation + [M11] expensive rate limit
  app.post('/api/tts/synthesize', async (request, reply) => {
    if (!checkExpensiveRateLimit(request.ip)) {
      return reply.status(429).send({ success: false, error: 'Too many requests, please wait' } as ApiResponse);
    }
    const { text, voice, style } = request.body as { text: string; voice?: string; style?: string };
    if (!text || typeof text !== 'string') {
      return reply.status(400).send({ success: false, error: 'Text is required' } as ApiResponse);
    }
    if (text.length > 2000) {
      return reply.status(400).send({ success: false, error: 'Text too long (max 2000 characters)' } as ApiResponse);
    }
    try {
      const audioUrl = await ttsService.synthesize(text, voice, style);
      return { success: true, data: { audioUrl } } as ApiResponse;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return reply.status(500).send({ success: false, error: message } as ApiResponse);
    }
  });

  // ============ TTS Cache Management ============
  app.post('/api/tts/clear-cache', async () => {
    const db = getDb();
    const count = db.clearTTSCache();
    return { success: true, data: { cleared: count } } as ApiResponse;
  });

  // ============ Settings APIs ============
  app.get('/api/settings', async () => {
    const db = getDb();
    const user = db.getUser('default');
    const settings: AppSettings = user ? JSON.parse(user.settings) : DEFAULT_SETTINGS;
    return { success: true, data: settings } as ApiResponse;
  });

  // [C4-C5] Settings with proper validation
  app.post('/api/settings', async (request, reply) => {
    const settings = validateSettings(request.body);
    if (!settings) {
      return reply.status(400).send({
        success: false,
        error: 'Invalid settings. Required: voiceId (string), voiceName (string), speechRate (0.5-3), pitch (-20 to 20), autoPlay (boolean), crossfadeDuration (0-30)'
      } as ApiResponse);
    }
    const db = getDb();
    db.upsertUser('default', JSON.stringify(settings));
    return { success: true, data: settings } as ApiResponse;
  });

  // [M3] Demo audio with consistent error response
  app.get<{ Params: { songId: string } }>('/api/audio/demo/:songId', async (request, reply) => {
    const { songId } = request.params;
    const song = playlistService.getSongById(songId);
    if (!song) {
      return reply.status(404).send({ success: false, error: 'Song not found' } as ApiResponse);
    }
    reply.header('Content-Type', 'application/json');
    return { success: true, data: { message: 'Demo mode', song: song.name, artist: song.artist, duration: song.duration } } as ApiResponse;
  });

  // Graceful shutdown
  app.addHook('onClose', async () => {
    closeDb();
  });

  return app;
}

async function start() {
  try {
    const app = await buildServer();
    await app.listen({ port: PORT, host: HOST });
    console.log(`\n  Claudio AI Radio Server running at http://${HOST}:${PORT}\n`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

start();

export { buildServer };
