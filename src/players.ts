import type { Action, Game } from "./rules/index";
import { camelNames } from "./theme";
export { camelNames };

export type Profile = { bot?: number; nickname: string; avatar: number; avatarUrl?: string };
export type ProfileStore = {
  read(): Profile | undefined;
  save(profile: Profile): void;
};
export type HistoryEntry = {
  leg: number;
  version: number;
  seat: number;
  text: string;
};
export function avatarUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 512) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return undefined;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "thirdwx.qlogo.cn" ||
      host === "wx.qlogo.cn" ||
      host === "qlogo.cn" ||
      host.endsWith(".qlogo.cn")
    ) {
      return parsed.href;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
export function nickname(value: unknown) {
  if (typeof value !== "string") return "";
  const clean = value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "").trim();
  let result = "", width = 0;
  for (const ch of clean) {
    width += ch.charCodeAt(0) < 128 ? 1 : 2;
    if (width > 12) break;
    result += ch;
  }
  return result.trimEnd();
}

export function syncedName(saved: string | undefined, incoming: unknown) {
  const name = nickname(incoming);
  if (!name || name === "微信用户") return saved || "";
  if (!saved || Array.from(name).slice(0, 6).join("") === saved) return name;
  return saved;
}
export function publicEntry(
  before: Game,
  after: Game,
  action: Action,
  auto = false,
): HistoryEntry {
  let text: string;
  if (action.type === "roll" && after.lastMove) {
    const m = after.lastMove;
    text =
      (auto ? "超时掷骰" : "掷骰") +
      " · " +
      camelNames[m.unit[0]] +
      "骆驼 " +
      m.steps +
      " 步" +
      (m.tile ? " · " + (m.tile.step === 1 ? "弹板 +1" : "沙坑 −1") : "") +
      " → 第 " +
      m.to +
      " 格";
  } else if (action.type === "ticket")
    text = "领取" + camelNames[action.color] + "色赛段预测卡";
  else if (action.type === "tile")
    text =
      "在第 " +
      action.space +
      " 格放置" +
      (action.step === 1 ? "折纸弹板" : "折纸沙坑");
  else text = "密封了" + (action.type === "winner" ? "冠军" : "垫底") + "预测";
  return { leg: before.leg, version: after.version, seat: before.turn, text };
}
const palette = [
  "#357e70",
  "#ca6646",
  "#4582ab",
  "#916ba4",
  "#bf8031",
  "#807542",
  "#a44a62",
  "#526896",
];
const avatarCache = new Map<string, HTMLImageElement | "loading" | "error">();
let createAvatarImage: (() => HTMLImageElement) | undefined;
let onAvatarReady: (() => void) | undefined;

export function setAvatarLoader(
  create: () => HTMLImageElement,
  onLoad: () => void,
) {
  createAvatarImage = create;
  onAvatarReady = onLoad;
}

function resolveAvatarImage(url?: string) {
  const safe = avatarUrl(url);
  if (!safe) return undefined;
  const cached = avatarCache.get(safe);
  if (cached && cached !== "loading" && cached !== "error") return cached;
  if (cached === "loading" || cached === "error" || !createAvatarImage) {
    return undefined;
  }
  avatarCache.set(safe, "loading");
  try {
    const img = createAvatarImage();
    img.onload = () => {
      avatarCache.set(safe, img);
      onAvatarReady?.();
    };
    img.onerror = () => {
      avatarCache.set(safe, "error");
    };
    img.src = safe;
  } catch {
    avatarCache.set(safe, "error");
  }
  return undefined;
}

export function avatar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  size = 13,
  url?: string,
) {
  const img = resolveAvatarImage(url);
  if (img && img.width > 0 && img.height > 0) {
    g.save();
    g.beginPath();
    g.arc(x, y, size, 0, Math.PI * 2);
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(img, x - size, y - size, size * 2, size * 2);
    g.restore();
    g.strokeStyle = "#d79940";
    g.lineWidth = Math.max(1, size * 0.14);
    g.stroke();
    g.restore();
    return;
  }
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  if (id >= 8) {
    const i=id-8;
    const hat=palette[i], skin=["#e9a76e","#f0bc89","#bf804d","#e9a569","#b87548","#df955f","#e6ae80"][i];
    const shape=(fill:string,...points:number[][])=>{
      g.fillStyle=fill;g.beginPath();points.forEach(([a,b],j)=>j?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill();
    };
    shape(hat,[-1,-.35],[-.65,-.9],[.38,-1],[1,-.52],[.83,.72],[0,1],[-.85,.7]);
    shape(skin,[-.74,-.28],[.68,-.35],[.61,.52],[0,.8],[-.58,.52]);
    shape("#fff2c7",[-1,-.23],[.52,-.86],[.96,-.52],[-.75,-.04]);
    shape(hat,[-.72,.33],[0,.64],[.7,.23],[.82,.78],[-.18,1]);
    g.fillStyle="#43261c";for(const x of [-.38,.2])g.fillRect(x,0,.17,.2);
    g.fillStyle="#efb345";g.fillRect(.31,-.65,.27,.27);
    g.restore();return;
  }
  const points =
    id % 3 === 0
      ? [
          [-1, 0.55],
          [-0.85, -0.55],
          [0, -1],
          [0.85, -0.55],
          [1, 0.55],
          [0, 1],
        ]
      : id % 3 === 1
        ? [
            [-1, -0.9],
            [0, -0.52],
            [1, -0.9],
            [0.75, 0.55],
            [0, 1],
            [-0.75, 0.55],
          ]
        : [
            [0, -1],
            [1, 0],
            [0.55, 0.85],
            [-0.55, 0.85],
            [-1, 0],
          ];
  g.fillStyle = palette[id] ?? palette[0];
  g.beginPath();
  points.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.closePath();
  g.fill();
  g.fillStyle = "#fff1c690";
  g.beginPath();
  g.moveTo(...(points[0] as [number, number]));
  g.lineTo(0, 0);
  g.lineTo(...(points[2] as [number, number]));
  g.closePath();
  g.fill();
  g.restore();
}
