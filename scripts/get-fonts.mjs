// Downloads Boska and Switzer from Fontshare into src/app/fonts, so the site serves them itself.
// Runs before "dev" and "build", and does nothing once the files are there.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const dir = new URL("../src/app/fonts/", import.meta.url);
const WANT = { boska: [400, 500], switzer: [400, 500, 600] };
const files = Object.entries(WANT).flatMap(([name, weights]) => weights.map((w) => ({ name, w, file: new URL(`${name}-${w}.woff2`, dir) })));

if (!files.every((f) => existsSync(f.file))) {
  const query = Object.entries(WANT).map(([n, w]) => `f[]=${n}@${w.join(",")}`).join("&");
  const res = await fetch(`https://api.fontshare.com/v2/css?${query}&display=swap`, { headers: { "User-Agent": "Mozilla/5.0 Chrome/120" } });
  if (!res.ok) throw new Error(`Fontshare answered ${res.status}. Try again, or add the .woff2 files to src/app/fonts by hand.`);
  const faces = (await res.text()).split("@font-face").slice(1);
  mkdirSync(dir, { recursive: true });
  for (const { name, w, file } of files) {
    const face = faces.find((f) => new RegExp(`font-family:\\s*['"]?${name}['"]?\\s*;`, "i").test(f) && new RegExp(`font-weight:\\s*${w}\\b`).test(f) && !/font-style:\s*italic/.test(f));
    const url = face?.match(/url\(['"]?([^'")]+\.woff2)['"]?\)/)?.[1];
    if (!url) throw new Error(`No ${name} ${w} in Fontshare's answer. Download it from fontshare.com as src/app/fonts/${name}-${w}.woff2`);
    const font = await fetch(url.startsWith("//") ? `https:${url}` : url);
    if (!font.ok) throw new Error(`Could not download ${name} ${w}: ${font.status}`);
    writeFileSync(file, Buffer.from(await font.arrayBuffer()));
  }
  console.log("Fonts saved to src/app/fonts");
}
