# Claudio AI 电台

> 把你的音乐品味蒸馏成一位私人 AI 电台主持人

AI 驱动的电台 DJ 应用，从网易云、QQ 音乐导入歌单，利用小米 MiMo LLM 和 TTS API 在歌曲之间生成 AI 主持人旁白，打造沉浸式听歌体验。

## 技术栈

- **后端：** TypeScript / Fastify (Node.js 20)
- **前端：** React 18 / Vite / Tailwind CSS
- **数据库：** JSON 文件持久化（无需额外数据库）
- **AI：** 小米 MiMo LLM + TTS（OpenAI 兼容协议）

## 快速开始

### 1. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env`，填入以下关键变量：

| 变量 | 说明 | 是否必填 |
|------|------|----------|
| `MIMO_API_KEY` | 小米 MiMo API 密钥（LLM 和 TTS 共用） | **必填** |
| `MIMO_LLM_URL` | LLM 接口地址 | 有默认值 |
| `MIMO_LLM_MODEL` | LLM 模型名 | 默认 `MiMo-V2.5` |
| `PORT` | 服务端口 | 默认 `3001` |
| `NODE_ENV` | 运行环境 | 默认 `development` |

### 2. 安装依赖

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 3. 运行

#### 开发模式（推荐）

```bash
npm run dev
```

同时启动：

- **后端** — `localhost:3001`（tsx watch 热重载）
- **前端** — `localhost:5173`（Vite dev server，自动代理 `/api` 到后端）

#### 生产构建

```bash
npm run build
npm start
```

编译 TypeScript + Vite 构建后，启动生产服务器（端口 3001，同时托管前端静态文件）。

#### Docker

```bash
# 先配置好 .env 文件
docker-compose up
```

多阶段构建，对外暴露端口 `3001`，包含健康检查。

## 项目结构

```
├── client/                    # React 前端
│   ├── src/
│   │   ├── App.tsx            # 路由：/player, /import, /settings
│   │   ├── main.tsx           # 入口
│   │   ├── hooks/useAudio.tsx # 音频播放上下文
│   │   ├── services/api.ts    # API 客户端
│   │   └── pages/             # 页面组件
│   ├── vite.config.ts
│   └── tailwind.config.js
├── server/                    # Fastify 后端
│   ├── src/
│   │   ├── server.ts          # 入口
│   │   ├── services/          # 业务逻辑
│   │   │   ├── playlist.service.ts  # 歌单导入 + 歌曲获取
│   │   │   ├── player.service.ts    # 播放器状态管理
│   │   │   ├── ai.service.ts        # MiMo LLM 集成
│   │   │   ├── tts.service.ts       # MiMo TTS 集成
│   │   │   └── arc.service.ts       # 情绪弧线引擎
│   │   └── db/database.ts     # JSON 文件数据库
│   └── data/                  # 持久化数据（gitignored）
├── shared/
│   └── types.ts               # 前后端共享类型
├── docs/                      # 项目文档
│   ├── PRD.md                 # 产品需求文档
│   ├── PRD-UI-SPEC-AND-TESTCASES.md   # UI 设计规范与测试用例
│   ├── DEV-RESOURCES-FIGMA-AND-TEST-TEMPLATES.md  # 开发资源包
│   ├── FIRST-PRINCIPLES.md    # 设计哲学
│   ├── OPTIMIZATION.md        # 优化路线图
│   └── MIMO-API-REFERENCE.txt # MiMo API 参考
├── .env.example               # 环境变量模板
├── Dockerfile                 # 多阶段 Docker 构建
└── docker-compose.yml         # Docker Compose 配置
```

## 核心页面

| 路由 | 功能 |
|------|------|
| `/player` | 主播放器页面（电台播放、AI DJ 旁白） |
| `/import` | 歌单导入（网易云 / QQ 音乐） |
| `/settings` | 设置（语音、语速、TTS 参数） |

## 核心特性

- **情绪弧线引擎** — 每次听歌会话遵循 开场 → 升温 → 高潮 → 收尾 的情绪曲线，智能选歌
- **AI DJ 旁白** — MiMo LLM 生成文学风格的歌曲介绍，TTS 合成语音
- **跨平台歌单导入** — 支持网易云音乐、QQ 音乐歌单链接
- **TTS 缓存** — 基于内容哈希的语音缓存，避免重复生成

## 数据存储

使用自定义 JSON 文件数据库，数据保存在 `server/data/claudio-db.json`。备份该文件即可备份所有数据（歌曲、歌单、播放历史、收藏等）。
