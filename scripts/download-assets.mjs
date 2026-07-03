import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { dirname } from 'path';

const assets = [
  // Background images
  { url: 'https://lms.emg.edu.vn/pluginfile.php/1/theme_emgelementary/loginpage_blurimg/0/upper_background2.png', path: 'public/images/upper_background2.png' },
  { url: 'https://lms.emg.edu.vn/pluginfile.php/1/theme_emgelementary/loginpage_upperimg/0/Login_GUI_Big.png', path: 'public/images/Login_GUI_Big.png' },
  { url: 'https://lms.emg.edu.vn/theme/emgelementary/pix/login/lower_background.png', path: 'public/images/lower_background.png' },
  // Logos
  { url: 'https://lms.emg.edu.vn/theme/emgelementary/pix/login/logo_emg.svg', path: 'public/images/logo_emg.svg' },
  { url: 'https://lms.emg.edu.vn/theme/emgelementary/pix/login/logo.png', path: 'public/images/logo.png' },
  // Favicon
  { url: 'https://lms.emg.edu.vn/pluginfile.php/1/core_admin/favicon/64x64/1778478995/logo40x40.png', path: 'public/seo/favicon.png' },
];

async function download(asset) {
  const dir = dirname(asset.path);
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });
  try {
    const res = await fetch(asset.url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(asset.path, buf);
    console.log(`✓ ${asset.path} (${buf.length} bytes)`);
  } catch (e) {
    console.error(`✗ ${asset.path}: ${e.message}`);
  }
}

// Download 4 at a time
for (let i = 0; i < assets.length; i += 4) {
  await Promise.all(assets.slice(i, i + 4).map(download));
}
console.log('Done!');
