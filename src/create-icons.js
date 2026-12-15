/**
 * Icon Generator for PawnBook
 * Creates a professional .ico file from SVG
 * Run: node src/create-icons.js
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// PawnBook logo SVG - Emerald/Gold theme with diamond
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#064e3b"/>
      <stop offset="100%" style="stop-color:#022c22"/>
    </linearGradient>
    <linearGradient id="diamondGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#fcd34d"/>
      <stop offset="50%" style="stop-color:#f59e0b"/>
      <stop offset="100%" style="stop-color:#d97706"/>
    </linearGradient>
    <linearGradient id="shineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#ffffff;stop-opacity:0"/>
      <stop offset="50%" style="stop-color:#ffffff;stop-opacity:0.6"/>
      <stop offset="100%" style="stop-color:#ffffff;stop-opacity:0"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <!-- Background rounded square -->
  <rect x="16" y="16" width="224" height="224" rx="48" fill="url(#bgGrad)"/>
  <!-- Subtle pattern overlay -->
  <g opacity="0.08">
    <path d="M0 0h256v256H0z" fill="url(#pattern)"/>
  </g>
  <!-- Diamond shape -->
  <g transform="translate(128, 128)">
    <polygon points="0,-62 54,0 0,62 -54,0" fill="url(#diamondGrad)" filter="url(#glow)" stroke="#fff" stroke-width="1.5" stroke-opacity="0.3"/>
    <!-- Inner facets -->
    <polygon points="0,-42 36,0 0,42 -36,0" fill="none" stroke="#fff" stroke-width="1" stroke-opacity="0.2"/>
    <polygon points="0,-22 19,0 0,22 -19,0" fill="none" stroke="#fff" stroke-width="0.5" stroke-opacity="0.15"/>
    <!-- Center sparkle -->
    <polygon points="0,-8 5,0 0,8 -5,0" fill="#fff" opacity="0.9"/>
    <!-- Shine sweep -->
    <rect x="-70" y="-70" width="140" height="140" fill="url(#shineGrad)" transform="rotate(-30)">
      <animateTransform attributeName="transform" type="rotate" from="-30" to="330" dur="3s" repeatCount="indefinite"/>
    </rect>
  </g>
  <!-- Rupee symbol subtle watermark -->
  <text x="128" y="200" font-family="system-ui, sans-serif" font-size="28" font-weight="700" fill="#fcd34d" fill-opacity="0.15" text-anchor="middle">₹</text>
</svg>`;

// Sizes needed for .ico
const sizes = [16, 24, 32, 48, 64, 128, 256];

async function generateIcons() {
  const buildDir = path.join(__dirname, '..', 'build');
  const srcDir = path.join(__dirname, '..', 'src');

  if (!fs.existsSync(buildDir)) {
    fs.mkdirSync(buildDir, { recursive: true });
  }

  // Write SVG
  const svgPath = path.join(srcDir, 'icon.svg');
  fs.writeFileSync(svgPath, logoSvg);
  console.log('✓ Created icon.svg');

  // Try to use electron-icon-builder if available
  try {
    const iconBuilder = require('electron-icon-builder');
    await new Promise((resolve, reject) => {
      iconBuilder({
        input: svgPath,
        output: buildDir,
        flatten: true,
        ico: true,
        icns: false,
        png: sizes
      }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    console.log('✓ Generated icons via electron-icon-builder');
  } catch (e) {
    console.log('electron-icon-builder not available, trying alternative...');

    // Try sharp for PNG generation
    try {
      const sharp = require('sharp');
      for (const size of sizes) {
        const pngPath = path.join(buildDir, `icon-${size}.png`);
        await sharp(Buffer.from(logoSvg))
          .resize(size, size)
          .png()
          .toFile(pngPath);
        console.log(`  ✓ icon-${size}.png`);
      }

      // Create .ico using ImageMagick if available
      try {
        const pngFiles = sizes.map(s => path.join(buildDir, `icon-${s}.png`)).join(' ');
        execSync(`magick convert ${pngFiles} ${path.join(buildDir, 'icon.ico')}`, { stdio: 'ignore' });
        console.log('✓ Created icon.ico via ImageMagick');
      } catch (e2) {
        console.log('ImageMagick not available. Creating basic .ico placeholder...');
        // Create a minimal valid .ico file manually
        createBasicIco(buildDir);
      }
    } catch (e3) {
      console.log('Sharp not available. Creating basic .ico placeholder...');
      createBasicIco(buildDir);
    }
  }

  // Create license.txt
  const licensePath = path.join(buildDir, 'license.txt');
  const licenseText = `PawnBook - Pawn Shop Management System
Version 1.0.0
© 2026 Ashok Accounting. All rights reserved.

Designed and developed by Ashok Accounting.

This software is proprietary. Unauthorized copying,
distribution, or modification is strictly prohibited.

For licensing inquiries, contact Ashok Accounting.`;
  fs.writeFileSync(licensePath, licenseText);
  console.log('✓ Created license.txt');

  console.log('\n✅ Icon generation complete!');
  console.log(`Build folder: ${buildDir}`);
  console.log('Files created:');
  fs.readdirSync(buildDir).forEach(f => console.log(`  - ${f}`));
}

function createBasicIco(buildDir) {
  // Minimal valid ICO with 256x256 PNG embedded
  // This is a fallback - proper icons need the tools above
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // Reserved
  icoHeader.writeUInt16LE(1, 2); // Type (1 = ICO)
  icoHeader.writeUInt16LE(1, 4); // Count (1 image)

  const icoDir = Buffer.alloc(16);
  icoDir.writeUInt8(0, 0); // Width (0 = 256)
  icoDir.writeUInt8(0, 1); // Height (0 = 256)
  icoDir.writeUInt8(0, 2); // Color count
  icoDir.writeUInt8(0, 3); // Reserved
  icoDir.writeUInt16LE(1, 4); // Color planes
  icoDir.writeUInt16LE(32, 6); // Bits per pixel
  const pngBuffer = fs.readFileSync(path.join(buildDir, 'icon-256.png'));
  icoDir.writeUInt32LE(pngBuffer.length, 8); // Size of image data
  icoDir.writeUInt32LE(22, 12); // Offset

  const icoBuffer = Buffer.concat([icoHeader, icoDir, pngBuffer]);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);
  console.log('✓ Created basic icon.ico');
}

generateIcons().catch(console.error);