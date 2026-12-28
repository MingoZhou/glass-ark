# 养一缸世界 · Windows 桌面试玩版

下载 Windows 压缩包，完整解压后双击「养一缸世界.exe」。这是免安装、未签名的 x64 预览版。也可以使用根目录的 index.html 离线游玩。网页版和桌面版各自保存进度，升级前建议先备份。

## 本地开发

使用 Node.js 22，在仓库根目录运行下面的命令。游戏页已内置模型和材质，运行时无需连接素材服务器。

```sh
python3 src3/build.py
cd desktop
npm install
npm run prep
npm start
npm run dist
```

改动游戏页后重新执行 prep。dist 会自动执行 prep 并在 desktop/dist/ 生成 Windows 版本。在 GitHub Actions 的 Build desktop (Windows) 中也可以手动构建。

## 窗口

F11 切换全屏。先结束入缸探险，回到桌面观赏视角。点显示器图标让生态缸以小窗常驻，移到顶边可切换置顶、大小、透明度或回到完整窗口。用 --widget 参数启动可直接进入小窗。原版和新版桌面端沿用 app://ark 来源，窗口配置存放在用户数据目录中的 desk.json。

主进程 main.js 负责本地协议和系统托盘。preload.js 只暴露窗口控制接口。prep.js 把网页、游戏和 Three.js 许可复制到 game/。不含 Steamworks、支付系统或云端同步。尚未完成 macOS 和 Linux 桌面测试。
