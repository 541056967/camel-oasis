import { mysqlStore, localStore, roomDatabaseUrl } from "./store";
import { serve } from "./rooms";
import { exchange } from "./auth";
const {
  WX_APPID,
  WX_SECRET,
  HOST = "127.0.0.1",
  PORT = "8078",
  NODE_ENV,
} = process.env;
const healthOnly =
  process.env.CLOUD_LOCAL_HTTP === "1" &&
  NODE_ENV === "development" &&
  !WX_APPID &&
  !WX_SECRET;
const verify =
  WX_APPID && WX_SECRET ? exchange(WX_APPID, WX_SECRET) : undefined;
if (
  !verify &&
  !healthOnly &&
  (WX_APPID || WX_SECRET || NODE_ENV === "production" || HOST !== "127.0.0.1")
)
  throw Error("请在服务端配置 WX_APPID 和 WX_SECRET");
async function start() {
  const databaseUrl = roomDatabaseUrl(process.env);
  const store = databaseUrl
    ? await mysqlStore(databaseUrl)
    : NODE_ENV === "production" || healthOnly
      ? undefined
      : localStore(process.env.ROOM_DATA_DIR || ".room-data");
  serve(
    Number(PORT),
    HOST,
    90000,
    healthOnly
      ? async () => {
          throw Error("本地容器仅开放 HTTP 调试");
        }
      : verify,
    store,
  ).on("listening", () =>
    console.log(
      healthOnly
        ? "云托管本地 HTTP 调试"
        : verify
          ? "微信验证已开启"
          : "本地访客模式",
    ),
  );
}
void start();
