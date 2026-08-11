import sharp from 'sharp';

// design/icon-source.png(正方形の元絵)から、PWA/favicon用の各サイズを書き出す。
// 元絵を差し替えたら `npm run icons` を実行するだけで全サイズを作り直せる。
const SOURCE = 'design/icon-source.png';

const targets = [
  { file: 'public/pwa-512.png', size: 512 },
  { file: 'public/pwa-maskable-512.png', size: 512 },
  { file: 'public/pwa-192.png', size: 192 },
  { file: 'public/apple-touch-icon.png', size: 180 },
  { file: 'public/favicon.png', size: 64 },
];

for (const { file, size } of targets) {
  await sharp(SOURCE).resize(size, size, { fit: 'cover' }).toFile(file);
  console.log(`generated ${file} (${size}x${size})`);
}
