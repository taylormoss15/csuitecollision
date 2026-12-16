/** Cookie jar for the preview, kept in localStorage (the "server" runs in the same tab). */
const KEY = "csuite-preview-cookies";
let mem: Record<string, string> = {};
const load = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return mem;
  }
};
const save = (c: Record<string, string>) => {
  mem = c;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {}
};
export async function cookies() {
  return {
    get: (name: string) => {
      const v = load()[name];
      return v === undefined ? undefined : { name, value: v };
    },
    set: (name: string, value: string) => save({ ...load(), [name]: value }),
    delete: (name: string) => {
      const c = load();
      delete c[name];
      save(c);
    },
  };
}
export async function headers() {
  return new Headers();
}
