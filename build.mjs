import { build } from "esbuild";
import {
  existsSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  statSync,
} from "node:fs";
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined)
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}
const endpoint = process.env.WX_ROOM_URL || "ws://127.0.0.1:8078";
const cloudEnv = process.env.WX_CLOUD_ENV || "";
const cloudService = process.env.WX_CLOUD_SERVICE || "";
if (endpoint !== "ws://127.0.0.1:8078" && new URL(endpoint).protocol !== "wss:")
  throw Error("远程服务须使用 wss://");
for (const [dir, name] of [
  ["web", "browser"],
  ["minigame", "wechat"],
]) {
  await build({
    entryPoints: ["src/" + name + ".ts"],
    outfile: dir + "/game.js",
    bundle: true,
    define: {
      __ROOM_URL__: JSON.stringify(endpoint),
      __CLOUD_ENV__: JSON.stringify(cloudEnv),
      __CLOUD_SERVICE__: JSON.stringify(cloudService),
    },
    minify: true,
    target: "es2018",
    banner: {
      js:
        "/*! " +
        readFileSync("node_modules/three/LICENSE", "utf8") +
        readFileSync("vendor/PaperTrails-LICENSE", "utf8") +
        " */",
    },
    legalComments: "inline",
  });
  mkdirSync(dir + "/stock", { recursive: true });
  for (const file of readdirSync("vendor/paper"))
    copyFileSync(
      "vendor/paper/" + file,
      dir + "/" + (file.startsWith("page") ? "stock/" : "") + file,
    );
  for (const file of readdirSync("vendor/audio"))
    copyFileSync("vendor/audio/" + file, dir + "/stock/" + file);
  if (dir === "minigame")
    writeFileSync(dir + "/stock/game.js", "// Paper Trails page textures");
  const sub = readdirSync(dir + "/stock").reduce(
    (n, f) => n + statSync(dir + "/stock/" + f).size,
    0,
  );
  const size = readdirSync(dir)
    .filter((f) => f !== "stock")
    .reduce((n, f) => n + statSync(dir + "/" + f).size, 0);
  console.log(dir, { main: size, stock: sub, total: size + sub });
  if (dir === "minigame" && size > 3000000) throw Error("主包超过预算");
}
