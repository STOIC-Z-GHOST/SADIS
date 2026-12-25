export const etb = (n: number) => `${n.toLocaleString("en-US")} ETB`;
const f = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
export const short = (d: string) => f(d, { day: "numeric", month: "short" });
export const long = (d: string) => f(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const stay = (a: string, b: string) => `${short(a)} – ${short(b)}`;
