# EnglishPlayer-ChromePlugin

一个用于英语听力练习的 Chrome 扩展音频播放器。

## 功能

- 自动读取 `extension/audio/` 目录下的 `.mp3` 文件
- 按"最近添加时间"倒序展示
- 支持播放/暂停、±3 秒快退快进、变速播放
- 快捷键：`Space` 播放/暂停，`Cmd/Ctrl + ←/→` 快退/快进 3 秒

## 本地开发 / 使用

1. 克隆仓库

   ```bash
   git clone https://github.com/lvrice/EnglishPlayer-ChromePlugin.git
   ```

2. 下载音频素材

   本仓库**不跟踪 mp3 文件**（通过 `.gitignore` 排除），音频通过 GitHub Releases 分发。

   - 前往 [Releases](https://github.com/lvrice/EnglishPlayer-ChromePlugin/releases) 下载音频压缩包
   - 解压到 `extension/audio/` 目录
   - 或自行放入任意 `.mp3` 文件到 `extension/audio/`

3. 加载未打包扩展

   - 打开 Chrome → `chrome://extensions/`
   - 开启右上角"开发者模式"
   - 点击"加载已解压的扩展程序"，选择本项目的 `extension/` 目录

## 目录结构

```
extension/
├── audio/            # mp3 资源（git 不跟踪，自行放入）
│   └── .gitkeep
├── background.js     # service worker
├── manifest.json     # MV3 清单
├── offscreen.html    # 离屏文档（托管 <audio>）
├── offscreen.js      # 实际音频控制逻辑
├── popup.html        # 弹出窗 UI
├── popup.css
└── popup.js          # 弹出窗交互 + 自动枚举 audio/
subTitle/             # 配套字幕/文本
```
