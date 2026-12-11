# 纸艺赛道原型实施计划
按设计分三步交付，使用 TypeScript、Three.js、esbuild。
1. tests/stack.test.ts 先断言初始、两格落地、拆分、暂停和重放。用 tsx 运行确认缺少模块，再在 src/demo.ts 实现纯时间轴，重新测试。
2. src/world.ts 构造共享纸片模型、沙地与镜头。src/app.ts 提供渲染循环和画布控件。src/browser.ts、src/wechat.ts 分离触摸和生命周期。浏览器检查两种比例下的初始、堆叠与拆分。
3. build.mjs 输出 web 与 minigame 两套产物，检查类型、测试、包体和微信入口。记录工具及真机未验证项，保留复测命令。
