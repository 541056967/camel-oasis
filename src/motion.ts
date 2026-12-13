import { smooth } from "./demo";

/**
 * 第三轮动效独立开关：便于逐项对照与低画质降级。
 */
export const motionFlags = {
  idle: true,
  anticipation: true,
  settleBounce: true,
  dust: true,
  trapFlash: true,
  confetti: true,
  cameraSmooth: true,
};

/**
 * 7 层限幅衰减：保证高叠放时总摆幅与回弹不会按层数线性累加。
 */
export function stackDamping(tier: number) {
  return 1 / (1 + Math.max(0, tier) * 0.65);
}

/**
 * 单只骆驼的间歇性待机波（呼吸 + 间歇点头/摆耳 + 摆尾）。
 * 承重、乘坐、入场或奔跑时 weight 为 0，平滑淡出。
 */
export function idleMotion(time: number, id: number, weight: number) {
  if (!motionFlags.idle || weight <= 0) {
    return { breath: 0, headNod: 0, tailWag: 0 };
  }
  const phase = id * 2.37;
  const breath = 0.013 * Math.sin(2.15 * time + phase) * weight;

  // 每约 5.6 秒出现一次轻柔点头/摆耳脉冲，避免机械往复
  const nodWindow = Math.max(0, Math.sin(0.56 * time + phase * 1.13) - 0.58) / 0.42;
  const nodEnv = smooth(nodWindow);
  const headNod =
    nodEnv * (0.55 + 0.45 * Math.sin(5.2 * time + phase)) * weight;

  // 尾尖以错开相位间歇轻摆
  const wagWindow = Math.max(0, Math.sin(0.71 * time + phase * 0.77 + 1.4) - 0.52) / 0.48;
  const wagEnv = smooth(wagWindow);
  const tailWag = wagEnv * Math.sin(7.4 * time + phase) * weight;

  return { breath, headNod, tailWag };
}

/**
 * 起步蓄力（time ∈ [0, 0.22]）：移动组底层轻压前身。
 */
export function launchAnticipation(time: number) {
  if (!motionFlags.anticipation || time <= 0 || time >= 0.22) {
    return { dip: 0, pitch: 0, glow: 0 };
  }
  const u = time / 0.22;
  const bell = Math.sin(Math.PI * u);
  return {
    dip: -0.042 * bell,
    pitch: 0.055 * bell,
    glow: bell,
  };
}

/**
 * 落稳承重回弹（行走末尾 ~0.25s）：控制在 0.02–0.04 场景单位并在结束前衰减至 0。
 */
export function settleCushion(time: number, walkDuration: number, tier: number) {
  if (!motionFlags.settleBounce) return { dy: 0, pitch: 0 };
  const window = 0.25;
  const start = walkDuration - window;
  if (time <= start || time >= walkDuration) return { dy: 0, pitch: 0 };
  const u = (time - start) / window;
  const decay = (1 - u) * (1 - u);
  const wave = Math.sin(Math.PI * u * 1.65);
  const damp = stackDamping(tier);
  return {
    dy: -0.034 * wave * decay * damp,
    pitch: 0.032 * wave * decay * damp,
  };
}

/**
 * 领票与密封的三段式时间曲线（0–20% 抬起，20–80% 飞行，80–100% 落定）。
 */
export function cardPhases(u: number) {
  const clamped = Math.max(0, Math.min(1, u));
  const lift = clamped < 0.2 ? smooth(clamped / 0.2) : 1 - smooth((clamped - 0.2) / 0.6);
  const travel = smooth((clamped - 0.14) / 0.72);
  const settle =
    clamped > 0.8 && clamped < 1 ? Math.sin(Math.PI * ((clamped - 0.8) / 0.2)) : 0;
  return { lift, travel, settle };
}
