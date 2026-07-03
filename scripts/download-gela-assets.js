const http = require('https');
const fs = require('fs');
const path = require('path');

const logoUrl = 'https://gela.edu.vn/wp-content/uploads/2021/09/logo-gela-1.png';
const faviconUrl = 'https://gela.edu.vn/wp-content/uploads/2021/09/gela-1.ico';

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    http.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded ${url} to ${dest}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  const imagesDir = path.join(__dirname, '..', 'public', 'images');
  const seoDir = path.join(__dirname, '..', 'public', 'seo');
  
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }
  if (!fs.existsSync(seoDir)) {
    fs.mkdirSync(seoDir, { recursive: true });
  }

  try {
    await downloadFile(logoUrl, path.join(imagesDir, 'logo.png'));
    await downloadFile(faviconUrl, path.join(seoDir, 'favicon.ico'));
    console.log('All downloads completed successfully!');
  } catch (error) {
    console.error('Download failed:', error);
  }
}

main();
