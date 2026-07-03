/**
 * 真实豆瓣书评数据处理脚本
 * 从 1.45GB CSV 中提取有代表性的评论
 * 用 DeepSeek 批量分析读者行为模式
 */
const fs = require('fs');
const readline = require('readline');
const https = require('https');

const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY || process.env.AI_API_KEY || '';
const path = require('path');
const CSV_PATH = path.join(__dirname, '..', 'data', 'douban_1.csv');
const OUTPUT_PATH = path.join(__dirname, '..', 'data', 'reader_profiles_analyzed.json');

// 网文/小说相关标签
const FICTION_TAGS = [
  '小说', '网络小说', '文学', '中国文学', '外国文学', '科幻',
  '奇幻', '武侠', '言情', '悬疑', '推理', '玄幻', '仙侠',
  '都市', '青春', '穿越', '架空', '历史', '军事', '游戏',
  '灵异', '恐怖', '惊悚', '侦探', '冒险',
];

function isFiction(tag) {
  return FICTION_TAGS.some(t => tag.includes(t));
}

async function callDeepSeek(prompt) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      model: 'deepseek-v4-pro',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 4000,
    });
    const req = https.request({
      hostname: 'api.deepseek.com',
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DEEPSEEK_KEY}`,
      },
    }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          const j = JSON.parse(body);
          resolve(j.choices?.[0]?.message?.content || '');
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(60000, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(data);
    req.end();
  });
}

async function main() {
  console.log('📖 Reading CSV file...');
  
  // Step 1: Sample reviews (every Nth row to get diverse data)
  const sampled = [];
  let totalLines = 0;
  let fictionLines = 0;
  
  const rl = readline.createInterface({
    input: fs.createReadStream(CSV_PATH),
    crlfDelay: Infinity,
  });
  
  let isHeader = true;
  for await (const line of rl) {
    totalLines++;
    if (isHeader) { isHeader = false; continue; }
    
    // Sample every 100th line for fiction reviews
    if (totalLines % 100 === 0) {
      const parts = line.split('。');
      if (parts.length >= 6) {
        const tag = parts[0];
        const bookName = parts[1];
        const userName = parts[2];
        const date = parts[3];
        const comment = parts.slice(4, -2).join('。');
        const star = parseInt(parts[parts.length - 2]) || 3;
        const voteCount = parseInt(parts[parts.length - 1]) || 0;
        
        if (isFiction(tag) && comment.length > 10) {
          sampled.push({ tag, bookName, userName, date, comment, star, voteCount });
          fictionLines++;
        }
      }
    }
    
    if (totalLines % 1000000 === 0) {
      console.log(`  Scanned ${(totalLines / 1000000).toFixed(1)}M rows, sampled ${sampled.length} fiction reviews...`);
    }
    
    // Stop at 5,000 samples
    if (sampled.length >= 5000) break;
  }
  
  console.log(`\n📊 Processed ${totalLines.toLocaleString()} rows`);
  console.log(`📚 Sampled ${sampled.length} fiction reviews`);
  
  // Step 2: Batch analyze with DeepSeek (100 reviews per batch)
  console.log('\n🤖 Analyzing reader behavior patterns with DeepSeek...');
  
  const profiles = [];
  const batchSize = 100;
  
  for (let i = 0; i < sampled.length; i += batchSize) {
    const batch = sampled.slice(i, i + batchSize);
    const batchReviews = batch.map(r => 
      `[${r.tag}] ${r.userName}: ${r.comment} (${r.star}星)`
    ).join('\n');
    
    const prompt = `分析以下100条真实中文读者书评，提取读者行为模式。

指令：
1. 将评论按读者类型分为3类：小白读者（追求爽感、易弃文、评论简短情绪化）、老书虫（挑剔、关注文笔逻辑、评论详细）、编辑视角（关注数据/留存/题材趋势）
2. 统计每类的：平均打分、常见用词（前10个高频词或短语）、典型评论风格、弃文信号词
3. 输出纯JSON，不要任何解释：

{
  "xiaobai": {"count": 0, "avgStar": 0, "keywords": [], "style": "", "dropSignals": []},
  "laoshuchong": {"count": 0, "avgStar": 0, "keywords": [], "style": "", "dropSignals": []},
  "editor": {"count": 0, "avgStar": 0, "keywords": [], "style": "", "dropSignals": []}
}

评论内容：
${batchReviews}`;

    try {
      const response = await callDeepSeek(prompt);
      const match = response.match(/\{[\s\S]*\}/);
      if (match) {
        const analysis = JSON.parse(match[0]);
        profiles.push(analysis);
        console.log(`  Batch ${i / batchSize + 1}/${Math.ceil(sampled.length / batchSize)} ✓`);
      }
    } catch (e) {
      console.log(`  Batch ${i / batchSize + 1} failed: ${e.message}`);
    }
    
    // Rate limiting
    await new Promise(r => setTimeout(r, 500));
  }
  
  // Step 3: Merge all profiles
  console.log('\n📝 Merging analysis results...');
  
  const merged = {
    analyzedAt: new Date().toISOString(),
    totalReviews: sampled.length,
    batches: profiles.length,
    readerTypes: {
      小白读者: { count: 0, avgStar: 0, keywords: [], style: '', dropSignals: [] },
      老书虫: { count: 0, avgStar: 0, keywords: [], style: '', dropSignals: [] },
      编辑视角: { count: 0, avgStar: 0, keywords: [], style: '', dropSignals: [] },
    },
    sampleReviews: sampled.slice(0, 200), // 保留200条原始评论作为参考
  };
  
  const typeMap = { xiaobai: '小白读者', laoshuchong: '老书虫', editor: '编辑视角' };
  
  profiles.forEach(p => {
    for (const [key, cnKey] of Object.entries(typeMap)) {
      if (p[key]) {
        const t = merged.readerTypes[cnKey];
        t.count += p[key].count || 0;
        t.avgStar = ((t.avgStar * (merged.batches - 1 || 0)) + (p[key].avgStar || 0)) / Math.max(1, (merged.batches - 1 || 0) + 1);
        t.keywords = [...new Set([...t.keywords, ...(p[key].keywords || [])])].slice(0, 30);
        t.dropSignals = [...new Set([...t.dropSignals, ...(p[key].dropSignals || [])])].slice(0, 20);
        if (!t.style) t.style = p[key].style || '';
      }
    }
  });
  
  // Fix avgStar
  merged.readerTypes['小白读者'].avgStar = Math.round(merged.readerTypes['小白读者'].avgStar * 10) / 10;
  merged.readerTypes['老书虫'].avgStar = Math.round(merged.readerTypes['老书虫'].avgStar * 10) / 10;
  merged.readerTypes['编辑视角'].avgStar = Math.round(merged.readerTypes['编辑视角'].avgStar * 10) / 10;
  
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(merged, null, 2), 'utf-8');
  console.log(`\n✅ Analysis saved: ${OUTPUT_PATH}`);
  console.log(`📊 Reader type distribution:`, JSON.stringify({
    小白读者: merged.readerTypes['小白读者'].count,
    老书虫: merged.readerTypes['老书虫'].count,
    编辑视角: merged.readerTypes['编辑视角'].count,
  }));
}

main().catch(console.error);
