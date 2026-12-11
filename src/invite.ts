export type Launch = { query?: { room?: string } };
export function invitation(options?: Launch) {
  const code = options?.query?.room;
  return typeof code === "string" && /^[1-9]\d{5}$/.test(code)
    ? code
    : undefined;
}
