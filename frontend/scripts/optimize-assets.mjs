// frontend/scripts/optimize-assets.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "..", "public");

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch {
  console.error(
    'Missing "sharp". Run `npm install -D sharp` inside `frontend/` and re-run this script.',
  );
  process.exit(1);
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function run() {
  console.log("Optimizing public assets in:", publicDir);

  // 1. Convert 4 homepage collage PNGs -> optimized WebP (max 1000x1000)
  for (let i = 1; i <= 4; i++) {
    const srcPath = path.join(publicDir, `product-collage-${i}.png`);
    const destPath = path.join(publicDir, `product-collage-${i}.webp`);

    if (!(await fileExists(srcPath))) {
      console.warn(`Skipped (not found): product-collage-${i}.png`);
      continue;
    }

    const beforeStat = await fs.stat(srcPath);
    await sharp(srcPath)
      .resize({
        width: 1000,
        height: 1000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82, effort: 6 })
      .toFile(destPath);

    const afterStat = await fs.stat(destPath);
    console.log(
      `✓ product-collage-${i}.png (${formatKb(beforeStat.size)}) -> product-collage-${i}.webp (${formatKb(afterStat.size)})`,
    );
  }

  // 2. Generate lightweight 1200x630 OpenGraph default image
  const ogSource = path.join(publicDir, "product-collage-1.png");
  const ogDest = path.join(publicDir, "og-default.jpg");
  if (await fileExists(ogSource)) {
    await sharp(ogSource)
      .resize(1200, 630, { fit: "cover", position: "center" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(ogDest);
    const ogStat = await fs.stat(ogDest);
    console.log(`✓ Generated og-default.jpg (${formatKb(ogStat.size)})`);
  }

  // 3. Generate missing PWA / Android manifest icons from alpial-logo.png
  const logoSource = path.join(publicDir, "alpial-logo.png");
  if (await fileExists(logoSource)) {
    for (const iconSize of [192, 512]) {
      const iconDest = path.join(
        publicDir,
        `android-chrome-${iconSize}x${iconSize}.png`,
      );
      await sharp(logoSource)
        .resize(iconSize, iconSize, {
          fit: "contain",
          background: { r: 17, g: 24, b: 39, alpha: 1 }, // Tailwind gray-900 (#111827)
        })
        .png({ compressionLevel: 9 })
        .toFile(iconDest);
      const stat = await fs.stat(iconDest);
      console.log(
        `✓ Generated android-chrome-${iconSize}x${iconSize}.png (${formatKb(stat.size)})`,
      );
    }
  } else {
    console.warn("Skipped Android icons: alpial-logo.png not found.");
  }

  console.log(
    "\nDone! Once you visually confirm the new .webp files look crisp, you can delete product-collage-1.png through product-collage-4.png.",
  );
}

run().catch((err) => {
  console.error("Asset optimization failed:", err);
  process.exit(1);
});