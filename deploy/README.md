# 好友房单机部署

1. 本地执行 npm ci 和 npm run build:server。把 deploy 目录中的 rooms.cjs、compose.yaml 和 Caddyfile 复制到装有 Docker Compose 的服务器。服务端包已包含 ws，服务器不需要拉取 npm 依赖。
2. 将独立域名解析到服务器，开放 TCP 80、443。仅在服务器端配置 ROOM_DOMAIN（不含协议或路径）、WX_APPID 和 WX_SECRET。使用受保护的环境变量或权限 600 的 .env，不要提交密钥。执行 docker compose config -q 和 docker compose up -d。Caddy 自动申请证书，后端不直接暴露端口。
3. 在微信小游戏后台添加该域名为 socket 合法域名。客户端执行 WX_ROOM_URL=wss://你的域名 npm run build，再用开发者工具编译。普通 npm run build 会恢复本地访客模式，不用于正式发布。微信端使用 wx.login，服务端通过 jscode2session 获取身份，仅返回房间快照。请勿记录请求 URL 或登录报文。
4. 三个不同微信账号测试建房、邀请、冷启动/热启动预填房间号、确认加入、断网重连及最终预测。已有对局不被分享链接覆盖。仅在等待开局时提供分享。微信账号可重新输入房间号恢复仍保留的离线座位。浏览器入口只用于本地访客测试。

仅供联调。状态保存在单个进程中，服务重启丢失房间。公开运营前还需限流、监控、持久化及真机压力测试。
