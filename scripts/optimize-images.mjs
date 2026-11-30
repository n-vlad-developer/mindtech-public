// Prepares optimized venue images from the originals in /source-assets.
// Run manually after replacing a source file: `node scripts/optimize-images.mjs`.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const SRC = "source-assets";
const OUT = "src/assets/images";

await mkdir(OUT, { recursive: true });

// Мята Lounge — interior photo (1080×1920 portrait) uploaded to Q1.
// The card cover is 16:10, cropped around the neon logo on the wall.
const COVER_TOP = 550;
const COVER_HEIGHT = 675;
for (const width of [480, 800, 1080]) {
  const base = sharp(`${SRC}/myata-bg.webp`)
    .extract({ left: 0, top: COVER_TOP, width: 1080, height: COVER_HEIGHT })
    .resize({ width });
  await base.clone().webp({ quality: 78 }).toFile(`${OUT}/myata-cover-${width}.webp`);
  await base.clone().avif({ quality: 55 }).toFile(`${OUT}/myata-cover-${width}.avif`);
}

// Мята Lounge — official logo (1024×1024) uploaded to Q1.
for (const size of [192]) {
  await sharp(`${SRC}/myata-logo.webp`)
    .resize(size, size)
    .webp({ quality: 88 })
    .toFile(`${OUT}/myata-logo-${size}.webp`);
}

console.log("Images optimized →", OUT);
