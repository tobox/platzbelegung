export type SP = Promise<Record<string, string | string[] | undefined>>;

export async function readParams(sp: SP) {
  const raw = await sp;
  const get = (k: string) => {
    const v = raw[k];
    return Array.isArray(v) ? v[0] : v;
  };
  return { get, raw };
}
