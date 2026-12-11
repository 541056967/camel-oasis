# P2 规则引擎

运行 npm test。代码不依赖浏览器、微信或 Three.js。规则依据为 [第二版规则书转录](https://cunlema.cn/rules/285_260605_camel-up-second-edition.html) 与 [Table Coach](https://table.coach/games/camel-up-second-edition)。

调用 createGame(人数, 随机源) 开局。座位从 0 开始，房间层将起始玩家安排到 0 号位。track 的键为 1 至 16，数组从底到顶。冲线后保留越界坐标方便播放动画。rank 只返回五只比赛骆驼。随机源每次返回 [0,1) 内的数。

仅可信端持有 Game。用 legal(state) 给当前座位列出操作，切勿向其他玩家转发这份列表。play(state, seat, action, rng) 返回新状态，非法操作抛错。lastMove 包含骰面、实际移动组、初落点和最终位置。settlement 仅在结算动作上存在，记录实际金币变化。终局以 finished 和 winners 为准。网络发送前使用 view(state, seat) 并序列化，观察者用 -1，座位由服务端认证。不要广播原始预测动作。

3 至 8 人统一使用四种行动，关闭结盟。颜色用 purple 表示游戏原型中的第五色。P2 不含操作界面、网络、身份认证或超时计时器。
