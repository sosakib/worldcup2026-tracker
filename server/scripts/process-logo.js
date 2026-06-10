/**
 * One-time asset processing: generate theme-specific trophy logos.
 *  - fifa_trophy_dark.png  — white background removed (transparent), original gold. For dark navbar.
 *  - fifa_trophy_light.png — same cutout, darkened to deep bronze so it reads on white. For light navbar.
 * Run: node scripts/process-logo.js   (requires: npm i --no-save sharp)
 */
const path = require('path');
const sharp = require('sharp');

const LOGO_DIR = path.join(__dirname, '..', '..', 'client', 'public', 'assets', 'logo');
const SRC = path.join(LOGO_DIR, 'fifa_trophy.png');

async function main() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  // Cut out near-white background with a soft threshold so edges stay smooth
  const cutout = Buffer.from(data);
  for (let i = 0; i < cutout.length; i += channels) {
    const r = cutout[i], g = cutout[i + 1], b = cutout[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 235) {
      cutout[i + 3] = 0;
    } else if (lum > 215) {
      // soft edge: fade alpha between 215 and 235
      cutout[i + 3] = Math.round(cutout[i + 3] * (1 - (lum - 215) / 20));
    }
  }

  // Crop off the FIFA wordmark at the bottom (invisible on dark, wastes height
  // at navbar size), then trim transparent margins so the trophy fills the box.
  const cropHeight = Math.round(height * 0.77);

  // Two passes: sharp runs trim before extract within a single pipeline
  const darkCropped = await sharp(cutout, { raw: { width, height, channels } })
    .extract({ left: 0, top: 0, width, height: cropHeight })
    .png()
    .toBuffer();
  await sharp(darkCropped)
    .trim()
    .png()
    .toFile(path.join(LOGO_DIR, 'fifa_trophy_dark.png'));
  console.log('Wrote fifa_trophy_dark.png (transparent cutout)');

  // Light variant: darken gold to bronze (multiply RGB), keep cutout alpha
  const bronze = Buffer.from(cutout);
  for (let i = 0; i < bronze.length; i += channels) {
    bronze[i]     = Math.round(bronze[i] * 0.55);     // R
    bronze[i + 1] = Math.round(bronze[i + 1] * 0.50); // G
    bronze[i + 2] = Math.round(bronze[i + 2] * 0.40); // B
  }
  const lightCropped = await sharp(bronze, { raw: { width, height, channels } })
    .extract({ left: 0, top: 0, width, height: cropHeight })
    .png()
    .toBuffer();
  await sharp(lightCropped)
    .trim()
    .png()
    .toFile(path.join(LOGO_DIR, 'fifa_trophy_light.png'));
  console.log('Wrote fifa_trophy_light.png (bronze for light mode)');
}

main().catch(err => { console.error(err); process.exit(1); });
