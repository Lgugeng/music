# Claudio AI电台开发资源包：Figma设计稿JSON \+ 自动化测试脚本模板



## 一、Figma设计稿JSON数据（可直接导入）



以下是完整的Figma设计稿JSON数据，包含所有颜色、字体、组件和页面设计。你可以将其保存为`claudio\-figma\.json`文件，然后在Figma中通过\&\#34;文件 \&gt; 导入\&\#34;功能导入使用。



```JSON
{
  "name": "Claudio AI电台设计系统",
  "version": "1.0",
  "lastModified": "2026-05-25",
  "styles": {
    "colors": [
      {
        "name": "背景/主背景",
        "value": "#0A0A0A",
        "type": "solid"
      },
      {
        "name": "背景/卡片背景",
        "value": "#141414",
        "type": "solid"
      },
      {
        "name": "背景/悬浮背景",
        "value": "#1E1E1E",
        "type": "solid"
      },
      {
        "name": "分割线/默认",
        "value": "#2A2A2A",
        "type": "solid"
      },
      {
        "name": "强调/主强调",
        "value": "#1DB954",
        "type": "solid"
      },
      {
        "name": "强调/次强调",
        "value": "#FFFFFF",
        "type": "solid"
      },
      {
        "name": "强调/辅助强调",
        "value": "#B3B3B3",
        "type": "solid"
      },
      {
        "name": "强调/危险",
        "value": "#E22134",
        "type": "solid"
      },
      {
        "name": "文字/主要",
        "value": "#FFFFFF",
        "type": "solid"
      },
      {
        "name": "文字/次要",
        "value": "#B3B3B3",
        "type": "solid"
      },
      {
        "name": "文字/辅助",
        "value": "#727272",
        "type": "solid"
      }
    ],
    "typography": [
      {
        "name": "H1/歌曲名称",
        "fontFamily": "Inter",
        "fontWeight": 700,
        "fontSize": 32,
        "lineHeight": 40,
        "letterSpacing": 0
      },
      {
        "name": "H2/页面标题",
        "fontFamily": "Inter",
        "fontWeight": 600,
        "fontSize": 24,
        "lineHeight": 32,
        "letterSpacing": 0
      },
      {
        "name": "H3/艺术家名称",
        "fontFamily": "Inter",
        "fontWeight": 500,
        "fontSize": 18,
        "lineHeight": 24,
        "letterSpacing": 0
      },
      {
        "name": "Body 1/主要内容",
        "fontFamily": "Inter",
        "fontWeight": 400,
        "fontSize": 16,
        "lineHeight": 24,
        "letterSpacing": 0
      },
      {
        "name": "Body 2/辅助内容",
        "fontFamily": "Inter",
        "fontWeight": 400,
        "fontSize": 14,
        "lineHeight": 20,
        "letterSpacing": 0
      },
      {
        "name": "Caption/小字说明",
        "fontFamily": "Inter",
        "fontWeight": 400,
        "fontSize": 12,
        "lineHeight": 16,
        "letterSpacing": 0
      }
    ],
    "effects": [
      {
        "name": "阴影/专辑封面",
        "type": "dropShadow",
        "color": "rgba(0, 0, 0, 0.6)",
        "offset": { "x": 0, "y": 8 },
        "radius": 32,
        "spread": 0
      },
      {
        "name": "阴影/按钮",
        "type": "dropShadow",
        "color": "rgba(0, 0, 0, 0.4)",
        "offset": { "x": 0, "y": 4 },
        "radius": 16,
        "spread": 0
      }
    ]
  },
  "components": [
    {
      "name": "按钮/主要按钮",
      "type": "component",
      "properties": {
        "width": 48,
        "height": 48,
        "cornerRadius": 24,
        "fill": "#1DB954",
        "hoverFill": "#1ED760",
        "shadow": "阴影/按钮"
      }
    },
    {
      "name": "按钮/次要按钮",
      "type": "component",
      "properties": {
        "width": 48,
        "height": 48,
        "cornerRadius": 24,
        "fill": "#1E1E1E",
        "hoverFill": "#2A2A2A"
      }
    },
    {
      "name": "按钮/图标按钮",
      "type": "component",
      "properties": {
        "width": 32,
        "height": 32,
        "cornerRadius": 16,
        "fill": "transparent",
        "hoverFill": "#1E1E1E",
        "iconColor": "#B3B3B3",
        "hoverIconColor": "#FFFFFF"
      }
    },
    {
      "name": "进度条/播放进度条",
      "type": "component",
      "properties": {
        "height": 4,
        "fill": "#2A2A2A",
        "progressFill": "#1DB954",
        "thumbSize": 12,
        "thumbFill": "#FFFFFF"
      }
    },
    {
      "name": "进度条/音量滑块",
      "type": "component",
      "properties": {
        "height": 4,
        "fill": "#2A2A2A",
        "progressFill": "#FFFFFF",
        "thumbSize": 12,
        "thumbFill": "#FFFFFF"
      }
    },
    {
      "name": "输入框/默认",
      "type": "component",
      "properties": {
        "height": 48,
        "cornerRadius": 8,
        "fill": "#1E1E1E",
        "border": "#2A2A2A",
        "focusBorder": "#1DB954",
        "textColor": "#FFFFFF",
        "placeholderColor": "#727272"
      }
    }
  ],
  "pages": [
    {
      "name": "播放器主页面",
      "type": "frame",
      "background": "#0A0A0A",
      "width": 375,
      "height": 812,
      "children": [
        {
          "name": "顶部状态栏",
          "type": "frame",
          "y": 44,
          "width": 375,
          "height": 48,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "HORIZONTAL",
          "primaryAxisAlignItems": "SPACE_BETWEEN",
          "children": [
            {
              "name": "Logo",
              "type": "text",
              "characters": "Claudio",
              "style": "H3/艺术家名称",
              "fill": "#FFFFFF"
            },
            {
              "name": "设置按钮",
              "type": "component",
              "componentId": "按钮/图标按钮",
              "icon": "settings"
            }
          ]
        },
        {
          "name": "专辑封面",
          "type": "frame",
          "y": 132,
          "x": 37.5,
          "width": 300,
          "height": 300,
          "cornerRadius": 16,
          "shadow": "阴影/专辑封面",
          "children": [
            {
              "name": "封面图片",
              "type": "image",
              "width": 300,
              "height": 300,
              "cornerRadius": 16,
              "src": "https://picsum.photos/300/300"
            }
          ]
        },
        {
          "name": "歌曲信息",
          "type": "frame",
          "y": 464,
          "width": 375,
          "height": 80,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 8,
          "children": [
            {
              "name": "歌曲名称",
              "type": "text",
              "characters": "Creep",
              "style": "H1/歌曲名称",
              "fill": "#FFFFFF"
            },
            {
              "name": "艺术家名称",
              "type": "text",
              "characters": "Radiohead",
              "style": "H3/艺术家名称",
              "fill": "#B3B3B3"
            }
          ]
        },
        {
          "name": "进度条区域",
          "type": "frame",
          "y": 576,
          "width": 375,
          "height": 48,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 8,
          "children": [
            {
              "name": "进度条",
              "type": "component",
              "componentId": "进度条/播放进度条",
              "progress": 0.35
            },
            {
              "name": "时间显示",
              "type": "frame",
              "width": 327,
              "layoutMode": "HORIZONTAL",
              "primaryAxisAlignItems": "SPACE_BETWEEN",
              "children": [
                {
                  "name": "当前时间",
                  "type": "text",
                  "characters": "1:23",
                  "style": "Caption/小字说明",
                  "fill": "#B3B3B3"
                },
                {
                  "name": "总时长",
                  "type": "text",
                  "characters": "3:58",
                  "style": "Caption/小字说明",
                  "fill": "#B3B3B3"
                }
              ]
            }
          ]
        },
        {
          "name": "控制按钮区域",
          "type": "frame",
          "y": 656,
          "width": 375,
          "height": 80,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "HORIZONTAL",
          "primaryAxisAlignItems": "SPACE_BETWEEN",
          "counterAxisAlignItems": "CENTER",
          "children": [
            {
              "name": "上一首按钮",
              "type": "component",
              "componentId": "按钮/图标按钮",
              "icon": "skip-back"
            },
            {
              "name": "播放/暂停按钮",
              "type": "component",
              "componentId": "按钮/主要按钮",
              "icon": "play"
            },
            {
              "name": "下一首按钮",
              "type": "component",
              "componentId": "按钮/图标按钮",
              "icon": "skip-forward"
            },
            {
              "name": "音量控制",
              "type": "frame",
              "width": 100,
              "layoutMode": "HORIZONTAL",
              "itemSpacing": 8,
              "children": [
                {
                  "name": "音量图标",
                  "type": "component",
                  "componentId": "按钮/图标按钮",
                  "icon": "volume-2",
                  "size": 24
                },
                {
                  "name": "音量滑块",
                  "type": "component",
                  "componentId": "进度条/音量滑块",
                  "progress": 0.7,
                  "width": 68
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "name": "歌单导入页面",
      "type": "frame",
      "background": "#0A0A0A",
      "width": 375,
      "height": 812,
      "children": [
        {
          "name": "顶部状态栏",
          "type": "frame",
          "y": 44,
          "width": 375,
          "height": 48,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "HORIZONTAL",
          "primaryAxisAlignItems": "SPACE_BETWEEN",
          "children": [
            {
              "name": "返回按钮",
              "type": "component",
              "componentId": "按钮/图标按钮",
              "icon": "arrow-left"
            },
            {
              "name": "设置按钮",
              "type": "component",
              "componentId": "按钮/图标按钮",
              "icon": "settings"
            }
          ]
        },
        {
          "name": "页面标题区域",
          "type": "frame",
          "y": 132,
          "width": 375,
          "height": 80,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 8,
          "children": [
            {
              "name": "主标题",
              "type": "text",
              "characters": "导入你的歌单",
              "style": "H2/页面标题",
              "fill": "#FFFFFF"
            },
            {
              "name": "副标题",
              "type": "text",
              "characters": "将你的音乐品味蒸馏成AI电台",
              "style": "Body 1/主要内容",
              "fill": "#B3B3B3"
            }
          ]
        },
        {
          "name": "平台选择区域",
          "type": "frame",
          "y": 244,
          "width": 375,
          "height": 120,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 16,
          "children": [
            {
              "name": "平台选择标题",
              "type": "text",
              "characters": "选择音乐平台",
              "style": "Body 2/辅助内容",
              "fill": "#B3B3B3"
            },
            {
              "name": "平台按钮组",
              "type": "frame",
              "width": 327,
              "layoutMode": "HORIZONTAL",
              "itemSpacing": 16,
              "children": [
                {
                  "name": "网易云音乐按钮",
                  "type": "component",
                  "componentId": "按钮/次要按钮",
                  "width": 100,
                  "text": "网易云"
                },
                {
                  "name": "QQ音乐按钮",
                  "type": "component",
                  "componentId": "按钮/次要按钮",
                  "width": 100,
                  "text": "QQ音乐"
                },
                {
                  "name": "Spotify按钮",
                  "type": "component",
                  "componentId": "按钮/次要按钮",
                  "width": 100,
                  "text": "Spotify"
                }
              ]
            }
          ]
        },
        {
          "name": "输入区域",
          "type": "frame",
          "y": 400,
          "width": 375,
          "height": 120,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 16,
          "children": [
            {
              "name": "输入框标题",
              "type": "text",
              "characters": "输入歌单链接",
              "style": "Body 2/辅助内容",
              "fill": "#B3B3B3"
            },
            {
              "name": "歌单链接输入框",
              "type": "component",
              "componentId": "输入框/默认",
              "placeholder": "https://music.163.com/playlist?id=123456"
            },
            {
              "name": "导入按钮",
              "type": "component",
              "componentId": "按钮/主要按钮",
              "width": 327,
              "text": "开始导入"
            }
          ]
        },
        {
          "name": "进度显示区域",
          "type": "frame",
          "y": 556,
          "width": 375,
          "height": 160,
          "padding": { "left": 24, "right": 24 },
          "layoutMode": "VERTICAL",
          "itemSpacing": 16,
          "visible": false,
          "children": [
            {
              "name": "进度标题",
              "type": "text",
              "characters": "正在导入你的歌单...",
              "style": "Body 1/主要内容",
              "fill": "#FFFFFF"
            },
            {
              "name": "当前导入歌单",
              "type": "text",
              "characters": "我的最爱歌单 (65/120)",
              "style": "Body 2/辅助内容",
              "fill": "#B3B3B3"
            },
            {
              "name": "导入进度条",
              "type": "component",
              "componentId": "进度条/播放进度条",
              "progress": 0.54
            },
            {
              "name": "进度百分比",
              "type": "text",
              "characters": "54%",
              "style": "Caption/小字说明",
              "fill": "#B3B3B3"
            }
          ]
        }
      ]
    }
  ]
}
```



## 二、自动化测试脚本模板



### 2\.1 后端API测试（Jest \+ Supertest）



创建文件：`server/tests/api\.test\.ts`



```TypeScript
import request from 'supertest';
import { app } from '../src/server';

describe('Claudio AI电台 API测试', () => {
  // 测试服务器是否正常启动
  test('GET /api/health 应该返回200 OK', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
  });

  // 歌单导入接口测试
  describe('歌单导入接口测试', () => {
    test('POST /api/playlists/import 应该成功创建导入任务', async () => {
      const response = await request(app)
        .post('/api/playlists/import')
        .send({
          platform: 'netease',
          url: 'https://music.163.com/playlist?id=123456'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('taskId');
    });

    test('POST /api/playlists/import 无效链接应该返回错误', async () => {
      const response = await request(app)
        .post('/api/playlists/import')
        .send({
          platform: 'netease',
          url: 'https://invalid-url.com'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
    });

    test('GET /api/playlists/import/:taskId 应该返回导入进度', async () => {
      // 先创建一个导入任务
      const importResponse = await request(app)
        .post('/api/playlists/import')
        .send({
          platform: 'netease',
          url: 'https://music.163.com/playlist?id=123456'
        });

      const taskId = importResponse.body.taskId;

      // 查询导入进度
      const progressResponse = await request(app)
        .get(`/api/playlists/import/${taskId}`);

      expect(progressResponse.status).toBe(200);
      expect(progressResponse.body).toHaveProperty('status');
      expect(progressResponse.body).toHaveProperty('progress');
    });
  });

  // 播放器接口测试
  describe('播放器接口测试', () => {
    test('GET /api/player/next 应该返回下一首歌曲', async () => {
      const response = await request(app).get('/api/player/next');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('song');
      expect(response.body.data).toHaveProperty('audioUrl');
      expect(response.body.data).toHaveProperty('introduction');
    });

    test('POST /api/player/control 应该成功控制播放', async () => {
      const response = await request(app)
        .post('/api/player/control')
        .send({
          action: 'pause'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('currentState');
    });
  });
});
```



### 2\.2 前端组件测试（Jest \+ React Testing Library）



创建文件：`client/src/components/Player\.test\.tsx`



```TypeScript
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Player } from './Player';
import axios from 'axios';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Player组件测试', () => {
  beforeEach(() => {
    // Mock音频对象
    global.Audio = jest.fn().mockImplementation(() => ({
      src: '',
      play: jest.fn().mockResolvedValue(true),
      pause: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn()
    }));
  });

  test('Player组件应该正确渲染', async () => {
    // Mock API响应
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          song: {
            id: '123456',
            name: 'Creep',
            artist: 'Radiohead',
            album: 'Pablo Honey',
            albumCover: 'https://example.com/cover.jpg',
            duration: 238
          },
          audioUrl: '/api/audio/test.mp3',
          introduction: '这是一首经典的歌曲'
        }
      }
    });

    render(<Player />);

    // 等待组件加载完成
    await waitFor(() => {
      expect(screen.getByText('Creep')).toBeInTheDocument();
      expect(screen.getByText('Radiohead')).toBeInTheDocument();
    });

    // 检查播放按钮是否存在
    expect(screen.getByRole('button', { name: /播放/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /下一首/i })).toBeInTheDocument();
  });

  test('点击播放按钮应该切换播放状态', async () => {
    // Mock API响应
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          song: {
            id: '123456',
            name: 'Creep',
            artist: 'Radiohead',
            album: 'Pablo Honey',
            albumCover: 'https://example.com/cover.jpg',
            duration: 238
          },
          audioUrl: '/api/audio/test.mp3',
          introduction: '这是一首经典的歌曲'
        }
      }
    });

    render(<Player />);

    // 等待组件加载完成
    await waitFor(() => {
      expect(screen.getByText('Creep')).toBeInTheDocument();
    });

    // 点击播放按钮
    const playButton = screen.getByRole('button', { name: /播放/i });
    fireEvent.click(playButton);

    // 检查按钮是否变为暂停
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /暂停/i })).toBeInTheDocument();
    });
  });

  test('点击下一首按钮应该播放下一首歌曲', async () => {
    // Mock第一次API响应
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          song: {
            id: '123456',
            name: 'Creep',
            artist: 'Radiohead',
            album: 'Pablo Honey',
            albumCover: 'https://example.com/cover.jpg',
            duration: 238
          },
          audioUrl: '/api/audio/test1.mp3',
          introduction: '这是一首经典的歌曲'
        }
      }
    });

    // Mock第二次API响应（下一首）
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          song: {
            id: '789012',
            name: 'Karma Police',
            artist: 'Radiohead',
            album: 'OK Computer',
            albumCover: 'https://example.com/cover2.jpg',
            duration: 264
          },
          audioUrl: '/api/audio/test2.mp3',
          introduction: '这是另一首经典的歌曲'
        }
      }
    });

    render(<Player />);

    // 等待第一首歌加载完成
    await waitFor(() => {
      expect(screen.getByText('Creep')).toBeInTheDocument();
    });

    // 点击下一首按钮
    const nextButton = screen.getByRole('button', { name: /下一首/i });
    fireEvent.click(nextButton);

    // 检查是否切换到下一首歌曲
    await waitFor(() => {
      expect(screen.getByText('Karma Police')).toBeInTheDocument();
      expect(screen.getByText('Radiohead')).toBeInTheDocument();
    });
  });
});
```



### 2\.3 端到端测试（Cypress）



创建文件：`cypress/e2e/claudio\.cy\.ts`



```TypeScript
describe('Claudio AI电台端到端测试', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('应该正确加载首页', () => {
    cy.contains('Claudio').should('be.visible');
    cy.contains('导入你的歌单').should('be.visible');
  });

  it('应该能够导入歌单并开始播放', () => {
    // 选择网易云音乐平台
    cy.contains('网易云').click();
    
    // 输入歌单链接
    cy.get('input[placeholder*="歌单链接"]').type(
      'https://music.163.com/playlist?id=123456'
    );
    
    // 点击导入按钮
    cy.contains('开始导入').click();
    
    // 检查导入进度是否显示
    cy.contains('正在导入你的歌单').should('be.visible');
    
    // 等待导入完成并跳转到播放器页面
    cy.url().should('include', '/player', { timeout: 30000 });
    
    // 检查播放器页面是否正确加载
    cy.get('.album-cover').should('be.visible');
    cy.get('.song-info').should('be.visible');
    cy.get('.controls').should('be.visible');
    
    // 检查是否正在播放
    cy.get('button[aria-label*="暂停"]').should('be.visible');
  });

  it('应该能够控制播放', () => {
    // 先导入歌单并跳转到播放器页面
    cy.contains('网易云').click();
    cy.get('input[placeholder*="歌单链接"]').type(
      'https://music.163.com/playlist?id=123456'
    );
    cy.contains('开始导入').click();
    cy.url().should('include', '/player', { timeout: 30000 });
    
    // 暂停播放
    cy.get('button[aria-label*="暂停"]').click();
    cy.get('button[aria-label*="播放"]').should('be.visible');
    
    // 继续播放
    cy.get('button[aria-label*="播放"]').click();
    cy.get('button[aria-label*="暂停"]').should('be.visible');
    
    // 下一首
    cy.get('button[aria-label*="下一首"]').click();
    
    // 检查歌曲是否切换
    cy.get('.song-info h2').should('not.be.empty');
  });

  it('应该能够调节音量', () => {
    // 先导入歌单并跳转到播放器页面
    cy.contains('网易云').click();
    cy.get('input[placeholder*="歌单链接"]').type(
      'https://music.163.com/playlist?id=123456'
    );
    cy.contains('开始导入').click();
    cy.url().should('include', '/player', { timeout: 30000 });
    
    // 调节音量滑块
    cy.get('.volume-slider').then($slider => {
      const sliderWidth = $slider.width() || 0;
      const newPosition = sliderWidth * 0.5;
      
      cy.get('.volume-slider')
        .trigger('mousedown', { clientX: $slider.offset()!.left + newPosition })
        .trigger('mouseup');
    });
    
    // 检查音量是否变化
    cy.get('.volume-icon').should('have.class', 'volume-2');
  });

  it('应该支持响应式布局', () => {
    // 测试移动端布局
    cy.viewport('iphone-12');
    cy.contains('导入你的歌单').should('be.visible');
    
    // 测试平板端布局
    cy.viewport('ipad-2');
    cy.contains('导入你的歌单').should('be.visible');
    
    // 测试桌面端布局
    cy.viewport('macbook-13');
    cy.contains('导入你的歌单').should('be.visible');
  });
});
```



## 三、使用说明



### 3\.1 Figma设计稿导入方法

1. 将上面的JSON数据复制并保存为`claudio\-figma\.json`文件

2. 打开Figma，创建一个新的设计文件

3. 点击顶部菜单栏的\&\#34;文件 \&gt; 导入\&\#34;

4. 选择保存的JSON文件并导入

5. 导入完成后，你将看到完整的设计系统和页面设计

### 3\.2 测试脚本使用方法

1. 安装所需依赖：

```Bash
# 后端测试依赖
npm install --save-dev jest supertest @types/jest @types/supertest ts-jest

# 前端测试依赖
npm install --save-dev @testing-library/react @testing-library/jest-dom @types/testing-library__react

# 端到端测试依赖
npm install --save-dev cypress
```



2. 在`package\.json`中添加测试脚本：

```JSON
{
  "scripts": {
    "test:api": "jest server/tests/api.test.ts",
    "test:frontend": "jest client/src/components/",
    "test:e2e": "cypress open"
  }
}
```



3. 运行测试：

```Bash
# 运行后端API测试
npm run test:api

# 运行前端组件测试
npm run test:frontend

# 运行端到端测试
npm run test:e2e
```



需要我为你补充**完整的项目初始化脚本**和**Docker部署配置文件**吗？这样你可以一键启动整个开发环境。

