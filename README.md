# Beyond the Blue ｜ 向着更远的地方

[**在线乘车**](https://2683445453.github.io/Beyond-the-Blue/)　·　[下载离线版 HTML](https://raw.githubusercontent.com/2683445453/Beyond-the-Blue/main/index.html)

风在花坡上吹出一道道波浪，窗边的玻璃风铃轻轻晃动。两节朱红色的列车沿着海上铁道，穿过灯塔、渔村和积云投下的影子。

[![盛夏的海上列车、灯塔和野花](art/summer.jpg)](https://2683445453.github.io/Beyond-the-Blue/)

这是一件以盛夏旅行为主题的实时 3D 网页作品。灵感来自ヨルシカ的《老人と海》。画面由程序生成，海风、列车和风铃声由 Web Audio 实时合成，未使用歌曲录音。

## 选一个看海的位置

| 视角 | 按键 | 操作 |
| --- | --- | --- |
| 跟随列车 | 1 | 拖动环绕，滚轮或双指拉近、推远 |
| 车厢视角 | 2 | 坐在窗边，拖动环顾车厢 |
| 电影运镜 | 3 | 八组镜头自动轮换，左右方向键选镜 |
| 自由探索 | 4 | 拖动转向，WASD 移动，Q / E 升降，Shift 加速。触屏使用摇杆和升降箭头 |

按 **空格** 暂停或继续，点击倍速切换 0.5×、1×、1.5× 和 2×。按 **R** 重置镜头，**M** 开关环境声，**H** 隐藏界面，**F** 切换全屏，**P** 保存不带界面的 PNG 风景照。

![车窗外的帆船和小镇](art/window.jpg)

## 离线运行

下载根目录的 [index.html](index.html)，用支持 WebGL 2 的浏览器直接打开。Three.js、着色器、模型和纹理都已内嵌。默认静音，右上角可以开启声音。如果系统偏好减少动态效果，页面会从暂停状态开始。

## 开发与验证

使用 Node.js 22 或更高版本。修改源文件后运行以下命令，生成根目录的单文件版本。

```sh
npm ci
npm run build
```

- `src/journey.js` 负责整合场景，`src/director.js` 编排镜头，`src/app.js` 处理播放和输入。
- `src/ocean.js` 将多尺度风浪、倒影、日光和岸边泡沫结合。桥梁和列车倒影使用解析近似。
- `src/sky.js` 从 `art/cumulus.webp` 采样积云的受光、天光和不透明度。修改体积云后可用 `npm run bake` 重新烘焙。
- `npm run check:views` 检查五种画幅的列车构图与相机轨迹。
- `npm test` 重新构建并在 Edge 中离线检查桌面和模拟触屏下的交互与截图功能。`npm run preview` 更新以上两张实景图。浏览器相关脚本使用本机安装的 Microsoft Edge。

GitHub Pages 从 `main` 分支根目录提供页面。发布更新时同时提交修改后的源码和重新构建的 `index.html`。

使用 [Three.js](https://threejs.org/) r180，MIT 许可文本随 HTML 一同分发。
