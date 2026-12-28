/**
 * The picture of the page Built, from the map made by scripts/city.mjs:
 *   node scripts/city-shot.mjs [three-r128-folder]   → public/built/city.webp
 * Needs Playwright with Chromium, and Python with Pillow. The folder (the npm package three@0.128.0,
 * unpacked) serves three.js where jsdelivr cannot be reached.
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [three] = process.argv.slice(2), here = (f) => new URL(f, import.meta.url).pathname;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light' });
page.on('pageerror', (e) => { throw e; });
if (three) await page.route('**/npm/three@0.128.0/**', (r) => r.fulfill({ path: `${three}/${new URL(r.request().url()).pathname.split('three@0.128.0/')[1]}` }));
await page.route('https://city.local/**', (r) => r.fulfill({ path: here('../public/built/map/index.html'), contentType: 'text/html' }));
await page.goto('https://city.local/?layout=city&links=1', { waitUntil: 'networkidle' });
await page.addStyleTag({ content: '#stage{position:fixed;inset:0;max-width:none;padding:0;z-index:9;background:#f3f2ef}#gl{height:100vh;border:0;border-radius:0}' });
await page.evaluate(() => { dispatchEvent(new Event('resize')); render(); three.cam.position.sub(three.ctl.target).multiplyScalar(1.15).add(three.ctl.target); three.ctl.update(); });
await page.waitForTimeout(3000);
const png = here('../public/built/city.png');
await page.screenshot({ path: png });
await browser.close();
// Cut to what is drawn, with a margin, in the proportions the page gives the picture.
execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageChops
W, H = 1048, 545
im = Image.open(sys.argv[1]).convert('RGB')
x0, y0, x1, y1 = ImageChops.difference(im, Image.new('RGB', im.size, im.getpixel((2, 2)))).getbbox()
w = max((x1 - x0) * 1.06, (y1 - y0) * 1.06 * W / H); h = w * H / W; x = (x0 + x1 - w) / 2; y = (y0 + y1 - h) / 2
out = Image.new('RGB', (round(w), round(h)), im.getpixel((2, 2))); out.paste(im, (-round(x), -round(y)))
out.resize((2 * W, 2 * H), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=80, method=6)
`, png, here('../public/built/city.webp')]);
rmSync(png);
