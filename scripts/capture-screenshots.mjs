import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

/**
 * Captures crisp Retina (2x) screenshots of all 5 authenticated workslop screens
 * and saves them into public/screenshots/*.png for the Landing Page Features showcase.
 *
 * Usage:
 *   1. Start your dev server in another terminal: npm run dev
 *   2. Run: npm run capture:screenshots
 *
 * Auth options:
 *   - Set PLAYWRIGHT_EMAIL & PLAYWRIGHT_PASSWORD in .env.local for headless 1-command capture.
 *   - Or leave them unset: a visible browser opens at /login; sign in once and it auto-captures!
 */

const ROOT_DIR = process.cwd();
const OUTPUT_DIR = path.join(ROOT_DIR, "public", "screenshots");

function loadEnvLocal() {
  const envPath = path.join(ROOT_DIR, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const result = {};
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

const envLocal = loadEnvLocal();
const BASE_URL =
  process.env.CAPTURE_BASE_URL ||
  envLocal.CAPTURE_BASE_URL ||
  "http://localhost:3000";
const EMAIL = process.env.PLAYWRIGHT_EMAIL || envLocal.PLAYWRIGHT_EMAIL || "";
const PASSWORD =
  process.env.PLAYWRIGHT_PASSWORD || envLocal.PLAYWRIGHT_PASSWORD || "";

const SCREENS = [
  { name: "home", route: "/app", waitMs: 1200 },
  { name: "applications", route: "/app/applications", waitMs: 1000 },
  { name: "jobs", route: "/app/jobs", waitMs: 1000 },
  { name: "studio", route: "/app/studio", waitMs: 1000 },
  { name: "profile", route: "/app/profile", waitMs: 1800 }, // allow 3D WebGL lanyard to settle
];

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const hasCreds = Boolean(EMAIL && PASSWORD);
  const headless = hasCreds && process.env.HEADED !== "1";

  console.log(`\nworkslop Playwright Screenshot Capture`);
  console.log(`Target: ${BASE_URL}`);
  console.log(
    hasCreds
      ? `Mode: Automatic sign-in (${EMAIL})`
      : `Mode: Interactive sign-in (a browser window will open at /login)`
  );

  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });

  // Ensure light theme is enforced cleanly for consistent landing page cards
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem("workslop-theme", "light");
    } catch {
      // ignore
    }
  });

  const page = await context.newPage();

  try {
    await page.goto(`${BASE_URL}/login`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
  } catch {
    console.error(
      `\nCould not reach ${BASE_URL}/login. Make sure "npm run dev" is running first!`
    );
    await browser.close();
    process.exit(1);
  }

  if (hasCreds) {
    await page.fill('input[type="email"]', EMAIL);
    await page.fill('input[type="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname.startsWith("/app"), {
      timeout: 30000,
    });
  } else {
    console.log(
      `\n-> Sign in to your workslop account in the browser window. Capturing starts automatically once you reach /app...\n`
    );
    await page.waitForURL((url) => url.pathname.startsWith("/app"), {
      timeout: 180000,
    });
  }

  for (const screen of SCREENS) {
    const url = `${BASE_URL}${screen.route}`;
    console.log(`Capturing ${screen.name} (${screen.route})...`);
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(screen.waitMs);

    const outPath = path.join(OUTPUT_DIR, `${screen.name}.png`);
    await page.screenshot({
      path: outPath,
      fullPage: false,
      type: "png",
    });
    console.log(`  ✓ Saved ${path.relative(ROOT_DIR, outPath)}`);
  }

  await browser.close();
  console.log(
    `\nAll ${SCREENS.length} Retina screenshots saved to public/screenshots/!\n`
  );
}

main().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
