const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="128" fill="#6366F1"/>
  <text x="50%" y="55%" font-size="260" font-family="Arial, sans-serif" font-weight="bold" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle">₹</text>
</svg>`;

fs.writeFileSync(path.join(dir, 'icon.svg'), svgContent);

const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync(path.join(dir, 'icon-192x192.png'), png1x1);
fs.writeFileSync(path.join(dir, 'icon-192x192-maskable.png'), png1x1);
fs.writeFileSync(path.join(dir, 'icon-512x512.png'), png1x1);
fs.writeFileSync(path.join(dir, 'icon-512x512-maskable.png'), png1x1);

console.log('PWA icons created successfully');
