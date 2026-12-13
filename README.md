# 纸境沙旅

P3 本地同屏模式支持 3～8 人。选择人数并开始比赛，点击大金字塔或掷骰按钮移动。赛段票、观众牌和最终预测使用底部菜单。玩家面板可查看资产或退出。最终预测由持机人私下操作，其他玩家需要移开视线。所有人数均关闭结盟。尚未接入微信登录和联机。

## 运行

使用 Node 20、npm 和 Python 3。首次执行 npm ci，随后 npm start，打开 http://127.0.0.1:8077 。点击「演示叠跑」后可用「自动跟拍」切换全景锁定，「高清」切换省电分辨率并关闭动态投影，「性能」查看每秒采样的 FPS、帧时间 P95 和场景绘制调用。旧版 preview.html 仅供构图对照。

## 验证

- npm test 执行时间轴测试，包括 20 轮重置、暂停与重复点击。
- npm run build 执行类型检查并生成 web/game.js 与 minigame/game.js。构建时分别统计主包、stock 分包和总量，检查主包 300 万字节预算。地面为运行时生成的 2048 × 1536 RGBA 纹理，单份约 12 MiB，不含画布副本与 HUD。
- 保持服务运行，另一个终端执行 node smoke.mjs。需要本机 Chrome。检查 /tmp/oasis-*.png 的两种宽高比与四个阶段。脚本还在 Chrome 中模拟微信入口、触摸和三次前后台切换，无法覆盖原生 WebGL 兼容性。

## 微信复测

构建后在微信开发者工具导入含 project.config.json 的仓库根目录，选择小游戏，使用自己的小游戏 AppID 替换游客配置。检查横屏、微信 WebGL 2、离屏画布与触摸。记录工具的包体分析结果。真机测试按 docs/superpowers/specs/2026-12-08-camel-design.md 执行，记录平台版本、机型、温度状态、连续重播和内存情况。微信开发者工具、上传和真机均未验证。

## 折纸模型与许可

src/folds.ts 使用独立折面生成骆驼、棕榈叶和金字塔。vendor/pt 下的 materials、lights、post、colorcache、render、rng 模块改编自 [Paper Trails 源码](https://github.com/xikhar/papertrails/tree/5a284f71164ea3bd54ee788553e21f7f21a1b7b7/src)。MIT 许可见 vendor/PaperTrails-LICENSE，随两个构建包分发。

## 高清光照与景深

折纸模型使用原版纤维打包、纸片透光和 PCSS 软阴影算法。修改了 Three.js r180 的打包阴影深度读取、离屏画布创建和正交相机的深度重建。沙漠地面保留自绘赛道和双尺度纸张采样。禁用原版旅行者提灯、遮挡裁切与水面镜像。灯光与调色覆盖见 vendor/pt/config.js。

高清模式使用上游 med 采样档，阴影贴图为 1024。主绘制缓冲上限为 1600 × 960，支持浮点目标时请求 2 倍多重采样。后处理包含环境光遮蔽、景深、泛光、纸边和调色。HUD 单独绘制。省电模式释放后处理缓冲并关闭动态阴影。需在微信真机复测显存、深度解析、画质往返与帧时间。升级 Three.js 时复查 ShaderChunk 注入点。

## Paper Trails 原版贴图

四张 1024 × 1024 贴图直接来自 [Paper Trails 的固定版本](https://github.com/xikhar/papertrails/tree/5a284f71164ea3bd54ee788553e21f7f21a1b7b7/public/textures/paper)，存放于 vendor/paper。仓库 MIT 许可见 vendor/PaperTrails-LICENSE。构建复制原文件，不缩放或重新编码。卡纸 card_albedo.png 与 card_normal.jpg 随主包，地面 page_albedo.png 和 page_normal.jpg 随 stock 分包。灰度纹理以线性细节读取，地面采用双尺度交叉采样。微信分包或图片读取失败会打印警告并使用程序纸纹。原图解码后按 RGBA8 计约 16 MiB，另有 mipmap 和平台副本。花草、岩石与折纸造型为本项目绘制。微信分包仅通过模拟入口验证。

## P5 好友房本地联调
分别运行 npm run rooms 与 npm start。三个浏览器标签页打开 http://127.0.0.1:8077，进入好友房，首位创建，另外两位输入六位房间号，三人都准备后房主开局。node room-smoke.mjs 自动验证此流程，node full-game.mjs 检查本地终局、揭牌与再开。

服务默认仅监听 127.0.0.1:8078。浏览器使用当前主机的 8078 端口，微信端 src/wechat.ts 暂指向开发机回环地址。本地使用访客身份。微信正式构建已接入登录和邀请分享，参见[部署指南](deploy/README.md)。公网部署尚未执行。正式微信联机需配置可用的 WSS 服务与合法域名。开发机默认将对局原子写入 .room-data，云托管通过 ROOM_DATABASE_URL 使用共享 MySQL（InnoDB）。断网自动重连，关闭后可在大厅继续上次房间。房间从最后一次活动起保留 24 小时。主动退出会释放恢复资格。每回合 90 秒，在线超时自动掷骰。联机开局后，确认退出会永久撤销该局的恢复资格，由 AI 继承原座位的金币、卡片和回合。最后一位真人主动退出时关闭房间。重连期间或大厅中也可确认退出，离线请求会保存在本机，在恢复网络或下次启动后补发，服务端收到请求后生效。在线局结束后返回大厅重新建房。

### 微信云托管联机（免域名、免备案）

正式构建优先用 `wx.cloud.connectContainer` 经微信私有协议直连云托管容器，因此不需要 `socket 合法域名`，也不需要域名备案。构建时传入云托管环境 ID 与服务名：

```
WX_CLOUD_ENV=环境ID WX_CLOUD_SERVICE=服务名 WX_ROOM_URL=wss://默认公网域名 npm run build
```

`WX_CLOUD_SERVICE` 为空（默认）时退回 `wx.connectSocket` + `WX_ROOM_URL`，本地开发与开发者工具仍走这条；`connectContainer` 调用失败时也会自动回退。该能力要求基础库 ≥ 2.21.1。身份校验仍由 `wx.login` 的 code 在服务端换 openid，不依赖 `x-wx-openid` 请求头（iOS 高性能+ 模式下该头可能缺失）。


在项目根目录执行 `npm run build:cloud`，生成 `cloudcontainers/camel-rooms/rooms.cjs`。修改服务端后需重新构建。微信开发者工具的云托管本地调试配置在 `.cloudbase/container/debug.config.json`，服务名为 `camel-rooms`，容器端口为 8080。

- 本机已有可用 Docker 时，执行 `npm run cloud:local` 构建并启动容器，自动检查 http://127.0.0.1:18080/healthz 。可用 `CLOUD_DEBUG_PORT=18081 npm run cloud:local` 换端口。停止并移除调试容器用 `docker rm -f camel-rooms-local`。
- 没有 Docker 时，构建后执行 `NODE_ENV=development CLOUD_LOCAL_HTTP=1 HOST=127.0.0.1 PORT=18080 node cloudcontainers/camel-rooms/rooms.cjs`，可直接验证同一份服务包。切换到 Docker 前先按 Ctrl+C 停止该进程或换端口。
- 上述两种方式均可独立检查 HTTP 服务。微信工具的请求转发需要另外开启本地调试。模拟身份不用于房间鉴权，当前 HTTP 调试只提供健康检查。多人对局用 `npm run rooms` 在本机 8078 端口直连 WebSocket，正式环境使用 WSS 并在服务端配置微信凭据。

## AI 旅伴

- 本地模式先选总人数，再点「AI 旅伴」。点第 2～8 个已启用座位切换真人或旅伴，「单人挑战」将首位以外的座位设为旅伴。点击「完成」后开始比赛。再来一局保留配置。
- 好友房仅房主可在开局前管理。点「＋ 旅伴」手动添加，点已有旅伴移除。点「自动补齐」循环选择关闭或 3～8 人，开局时按目标人数补空位，不移除已有成员。满房时需房主先移除旅伴才能让新好友加入。房主建房后默认已准备，可以取消准备。其他真人加入后需手动准备。
- 默认标准难度、正常速度。休闲、标准、挑战分别采样 32、80、160 次，快速行动缩短思考等待。旅伴使用独立的模拟随机序列，读取当前座位可见的信息，复用真实移动逻辑估算名次。未来回合模拟只考虑掷骰和当前已放置的观众牌。无需模型服务或密钥。
- 联机由服务端执行旅伴行动。使用现有房间存储保存旅伴和回合期限，所有真人离线时无需后台推演。发布时先更新房间服务再更新小游戏客户端。
- 验证可运行 `npm test`。本地启动 `npm run rooms` 和 `npm start` 后，运行 `AI_URL=http://127.0.0.1:8077 node ai-smoke.mjs` 检查单人和好友房的操作流程。
