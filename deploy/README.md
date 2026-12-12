# 好友房单机部署

1. 本地执行 npm ci 和 npm run build:server。把 deploy 目录中的 rooms.cjs、compose.yaml 和 Caddyfile 复制到装有 Docker Compose 的服务器。服务端包已包含 ws，服务器不需要拉取 npm 依赖。
2. 将独立域名解析到服务器，开放 TCP 80、443。仅在服务器端配置 ROOM_DOMAIN（不含协议或路径）、WX_APPID 和 WX_SECRET。使用受保护的环境变量或权限 600 的 .env，不要提交密钥。执行 docker compose config -q 和 docker compose up -d。Caddy 自动申请证书，后端不直接暴露端口。
3. 在微信小游戏后台添加该域名为 socket 合法域名。客户端执行 WX_ROOM_URL=wss://你的域名 npm run build，再用开发者工具编译。普通 npm run build 会恢复本地访客模式，不用于正式发布。微信端使用 wx.login，服务端通过 jscode2session 获取身份，仅返回房间快照。请勿记录请求 URL 或登录报文。
4. 三个不同微信账号测试建房、邀请、冷启动/热启动预填房间号、确认加入、断网重连及最终预测。已有对局不被分享链接覆盖。仅在等待开局时提供分享。微信账号可重新输入房间号恢复仍保留的离线座位。浏览器入口只用于本地访客测试。

仅供联调。状态保存在单个进程中，服务重启丢失房间。公开运营前还需限流、监控、持久化及真机压力测试。

## P7.1 对局恢复

云托管内置 MySQL 可直接配置 MYSQL_ADDRESS（主机:端口）、MYSQL_USERNAME、MYSQL_PASSWORD、MYSQL_DATABASE（本游戏使用的库名），四项均为服务端配置。也可为所有实例配置同一个 `ROOM_DATABASE_URL`，指向同一个持久 MySQL（InnoDB） 数据库。连接用户首次启动需要建表权限，之后需要读写 camel_rooms 表。按数据库提供方要求配置加密连接。连接串仅用于服务端。运行 `npm run build:cloud` 并部署 camel-rooms，再上传对应小游戏构建。已有版本仅存于进程内存的房间无法迁移，请在旧对局结束后切换。

已配置数据库时，每次操作提交成功后才广播。多个实例以房间为单位串行更新，同一回合只结算一次。玩家最后离开后房间可恢复 24 小时。主动点击退出会放弃该席位。切后台或关闭小游戏保留恢复凭据。生产环境未配置连接串时沿用内存房间，只具备同进程重连能力。本地 `npm run rooms` 使用单进程文件存储，目录可通过 ROOM_DATA_DIR 指定。

MySQL 连接串示例为 `mysql://用户名:密码@内网主机:3306/数据库名`。数据库需预先创建，账号及密码中的特殊字符需进行 URL 百分号编码。需要校验证书的 TLS 连接时，在末尾添加 `?ssl=true`，私有 CA 可通过 NODE_EXTRA_CA_CERTS 指定。将连接串配置在云托管服务端，并确保所有实例能访问同一 MySQL 内网地址。切换数据库前结束旧房间，新版本会自动创建 InnoDB 表。
