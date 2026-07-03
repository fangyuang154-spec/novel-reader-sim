/**
 * 豆瓣读者书评数据下载器
 * 从 HuggingFace 下载真实豆瓣读书评论，提取读者行为特征
 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// 直接下载 HuggingFace 数据集原始文件（已有人上传的压缩版）
const DOWNLOAD_URLS = [
  // 使用 HuggingFace hf:// 协议的镜像
  'https://huggingface.co/datasets/larrylawl/douban-dushu/resolve/main/douban_dushu_train.jsonl',
];

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      // Follow redirects
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      
      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(dest);
        reject(new Error(`Download failed: ${response.statusCode}`));
        return;
      }

      const total = parseInt(response.headers['content-length'] || '0', 10);
      let downloaded = 0;
      
      response.on('data', (chunk) => {
        downloaded += chunk.length;
        if (total > 0) {
          process.stdout.write(`\rDownloading... ${((downloaded / total) * 100).toFixed(1)}% (${(downloaded / 1024 / 1024).toFixed(1)}MB/${(total / 1024 / 1024).toFixed(1)}MB)`);
        }
        file.write(chunk);
      });
      
      response.on('end', () => {
        file.end();
        console.log('\nDownload complete!');
        resolve();
      });
      
      response.on('error', (err) => {
        file.close();
        fs.unlinkSync(dest);
        reject(err);
      });
    }).on('error', reject);
  });
}

async function main() {
  for (const url of DOWNLOAD_URLS) {
    const filename = path.basename(url);
    const dest = path.join(DATA_DIR, filename);
    
    console.log(`Downloading: ${url}`);
    try {
      await downloadFile(url, dest);
      const stats = fs.statSync(dest);
      console.log(`Saved to: ${dest} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    } catch (err) {
      console.error(`Failed: ${err.message}`);
    }
  }
}

main().catch(console.error);
