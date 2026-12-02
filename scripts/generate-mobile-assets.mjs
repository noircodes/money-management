import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const assetsDir = path.resolve("assets");
fs.mkdirSync(assetsDir, { recursive: true });

const iconOnlySvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#1C1B18"/>
  <line x1="256" y1="680" x2="768" y2="680" stroke="#93C5FD" stroke-width="18" stroke-linecap="round"/>
  <text x="512" y="590" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="390" font-weight="600" letter-spacing="-8" fill="#FAF8F5">CF</text>
</svg>
`;

const iconForegroundSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <line x1="300" y1="652" x2="724" y2="652" stroke="#93C5FD" stroke-width="16" stroke-linecap="round"/>
  <text x="512" y="575" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="330" font-weight="600" letter-spacing="-6" fill="#FAF8F5">CF</text>
</svg>
`;

const iconBackgroundSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#1C1B18"/>
</svg>
`;

function buildSplashSvg({ bg, ink, muted, rule }) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="${bg}"/>
  <text x="1366" y="1350" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="220" font-weight="600" letter-spacing="-4" fill="${ink}">Cash Flow</text>
  <line x1="1046" y1="1428" x2="1686" y2="1428" stroke="${rule}" stroke-width="8" stroke-linecap="round"/>
  <text x="1366" y="1518" text-anchor="middle" font-family="sans-serif" font-size="56" font-weight="500" letter-spacing="4" fill="${muted}">BUKU KAS PRIBADI</text>
</svg>
`;
}

async function generate() {
  await sharp(Buffer.from(iconOnlySvg))
    .png()
    .toFile(path.join(assetsDir, "icon-only.png"));

  await sharp(Buffer.from(iconForegroundSvg))
    .png()
    .toFile(path.join(assetsDir, "icon-foreground.png"));

  await sharp(Buffer.from(iconBackgroundSvg))
    .png()
    .toFile(path.join(assetsDir, "icon-background.png"));

  await sharp(
    Buffer.from(
      buildSplashSvg({
        bg: "#FAF8F5",
        ink: "#1C1B18",
        muted: "#57534E",
        rule: "#1E40AF",
      })
    )
  )
    .png()
    .toFile(path.join(assetsDir, "splash.png"));

  await sharp(
    Buffer.from(
      buildSplashSvg({
        bg: "#121110",
        ink: "#F5F2EC",
        muted: "#B8B2A6",
        rule: "#93C5FD",
      })
    )
  )
    .png()
    .toFile(path.join(assetsDir, "splash-dark.png"));

  console.log("[assets] Generated icons and splash screens in assets/.");
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
