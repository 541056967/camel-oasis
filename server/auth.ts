export function exchange(
  appid: string,
  secret: string,
  get: (url: string) => Promise<Response> = (url) =>
    fetch(url, { signal: AbortSignal.timeout(8000), redirect: "error" }),
  apiBase = process.env.WX_API_BASE || "https://api.weixin.qq.com",
) {
  return async (code: string) => {
    if (typeof code !== "string" || !code || code.length > 512)
      throw Error("缺少微信登录凭证");
    const query = new URLSearchParams({
      appid,
      secret,
      js_code: code,
      grant_type: "authorization_code",
    });
    try {
      const res = await get(
        apiBase.replace(/\/+$/, "") + "/sns/jscode2session?" + query,
      );
      if (res.ok) {
        const data = await res.json();
        if (!data.errcode && typeof data.openid === "string" && data.openid)
          return data.openid as string;
        console.error("jscode2session rejected", {
          errcode: data.errcode,
          errmsg: data.errmsg,
        });
      } else {
        console.error("jscode2session http error", { status: res.status });
      }
    } catch (err) {
      const e = err as { name?: string; message?: string; cause?: { code?: string; message?: string } };
      console.error("jscode2session fetch error", {
        name: e?.name,
        message: e?.message,
        cause: e?.cause?.code ?? e?.cause?.message,
      });
    }
    throw Error("微信登录验证失败，请重试");
  };
}
