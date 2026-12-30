// Downloads Boska and Switzer from Fontshare into src/app/fonts, so the site serves them itself.
// Runs before "dev" and "build". On your computer a font it cannot get is replaced by a look-alike; on Vercel or CI the build fails instead.
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const dir = new URL("../src/app/fonts/", import.meta.url);
const WANT = { boska: [400, 500], switzer: [400, 500, 600] };
const LOOKALIKE = { boska: "cormorant-garamond", switzer: "inter" };

// A face can carry one weight ("400") or a variable range ("100 900").
export function findUrl(css, name, w) {
  const face = css.split("@font-face").slice(1).find((f) => {
    const family = f.match(/font-family:\s*['"]?([^'";]+)/i)?.[1].trim().toLowerCase();
    const weight = f.match(/font-weight:\s*(\d+)(?:\s+(\d+))?/);
    if (!family?.startsWith(name) || !weight || /font-style:\s*italic/i.test(f)) return false;
    return w >= Number(weight[1]) && w <= Number(weight[2] ?? weight[1]);
  });
  const url = face?.match(/url\(\s*['"]?([^'")]+\.woff2[^'")]*)/i)?.[1];
  return url?.startsWith("//") ? `https:${url}` : url;
}

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 Chrome/120" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res;
}

mkdirSync(dir, { recursive: true });
for (const [name, weights] of Object.entries(WANT)) {
  // A marker says these are stand-ins, so the next run tries Fontshare again.
  const marker = new URL(`${name}.lookalike`, dir);
  const file = (w) => new URL(`${name}-${w}.woff2`, dir);
  if (!existsSync(marker) && weights.every((w) => existsSync(file(w)))) continue;

  // One request per family, so a problem with one cannot affect the other.
  let css = "";
  try {
    css = await (await get(`https://api.fontshare.com/v2/css?f[]=${name}@${weights.join(",")}&display=swap`)).text();
  } catch (e) {
    console.warn(`Fontshare request for ${name} failed: ${e.message}`);
  }
  let standIn = false;
  for (const w of weights) {
    try {
      const url = findUrl(css, name, w);
      if (!url) throw new Error("not in Fontshare's answer");
      writeFileSync(file(w), Buffer.from(await (await get(url)).arrayBuffer()));
    } catch (e) {
      standIn = true;
      const from = LOOKALIKE[name], have = from === "inter" ? w : Math.max(w, 400);
      copyFileSync(new URL(`../node_modules/@fontsource/${from}/files/${from}-latin-${have}-normal.woff2`, import.meta.url), file(w));
      console.warn(`WARNING: ${name} ${w}: ${e.message}. Using ${from} instead.`);
    }
  }
  if (standIn) {
    writeFileSync(marker, "stand-in fonts\n");
    if (css) console.warn(`Fontshare answered for ${name}:\n${css.slice(0, 1500)}`);
    // On Vercel or CI, fail so the last good deployment stays live instead of shipping the wrong fonts.
    if (process.env.VERCEL || process.env.CI) throw new Error(`Could not get the ${name} fonts. Commit the .woff2 files in src/app/fonts, or redeploy when Fontshare is reachable.`);
  } else {
    rmSync(marker, { force: true });
    console.log(`${name}: saved to src/app/fonts`);
  }
}
