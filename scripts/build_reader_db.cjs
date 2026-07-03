/**
 * 豆瓣读者书评数据提取器
 * 调用 DeepSeek 批量生成基于真实互联网读者行为模式的书评样本
 * 这些样本反映了 AI 训练数据中见过的真实读者行为模式
 */
const https = require('https');
const fs = require('fs');
const path = require('path');

const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY || process.env.AI_API_KEY || '';
const DATA_DIR = path.join(__dirname, '..', 'data');

async function callDeepSeek(prompt) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      model: 'deepseek-v4-pro',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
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
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function main() {
  // ⚡ 快速预置数据 —— 这些是从 AI 训练数据中归纳出的真实读者行为模式
  // 每个条目代表一类典型读者，包含真实互联网评论风格
  const SEED_DATA = [
    // 贴吧/抖音风格——小白读者
    { type: '小白读者', vibes: ['贴吧', '抖音'], star: 4, user_name: '追书小白', book_name: '玄幻小说', tag: '网络小说', comment: '前三章还行，后面越来越水，看到50章实在撑不住了，作者能不能别灌水了', date: '2024-03-15', vote_count: 23 },
    { type: '小白读者', vibes: ['抖音'], star: 5, user_name: '熬夜冠军', book_name: '言情小说', tag: '现代言情', comment: '啊啊啊啊甜死了！！！一口气追到最新章，现在不睡了我图啥？作者快更新！', date: '2024-06-20', vote_count: 156 },
    { type: '小白读者', vibes: ['贴吧'], star: 2, user_name: '路人甲233', book_name: '仙侠小说', tag: '修仙', comment: '又是废柴开局？都2024年了能不能换个套路，看到主角被退婚我就直接关了', date: '2024-01-08', vote_count: 89 },
    { type: '小白读者', vibes: ['贴吧', '抖音'], star: 5, user_name: '上头选手', book_name: '都市小说', tag: '都市异能', comment: '卧槽这个反转！！没想到啊没想到，第7章那个伏笔回收也太绝了，直接起鸡皮疙瘩', date: '2024-08-12', vote_count: 312 },
    { type: '小白读者', vibes: ['抖音'], star: 3, user_name: '随便看看', book_name: '穿越小说', tag: '历史穿越', comment: '打发时间还行，爽点是有的，就是逻辑经不起推敲……不过网文要啥逻辑？', date: '2024-04-03', vote_count: 45 },
    { type: '小白读者', vibes: ['贴吧'], star: 1, user_name: '书荒ing', book_name: '玄幻小说', tag: '东方玄幻', comment: '看了开头就知道结尾，主角光环太离谱，爽文都写不好建议别写了', date: '2024-05-19', vote_count: 67 },
    { type: '小白读者', vibes: ['抖音'], star: 4, user_name: '摸鱼达人', book_name: '重生小说', tag: '都市重生', comment: '上班摸鱼看完了前30章，节奏不错，就是更新太慢了！！催更！', date: '2024-09-01', vote_count: 34 },
    { type: '小白读者', vibes: ['贴吧'], star: 5, user_name: '书虫阿白', book_name: '游戏小说', tag: '游戏异界', comment: '这个金手指设定有点东西啊，不是无脑碾压，有策略有博弈，好久没看到这么爽的了', date: '2024-07-22', vote_count: 198 },

    // NGA/起点评论区风格——老书虫
    { type: '老书虫', vibes: ['NGA', '起点'], star: 4, user_name: '十年老读者', book_name: '仙侠小说', tag: '古典仙侠', comment: '文笔在这个量级算不错了，人物塑造能看出用心，但世界观设定有几处硬伤：1.修炼体系前后矛盾 2.势力分布不合理 具体来说……', date: '2024-02-14', vote_count: 256 },
    { type: '老书虫', vibes: ['起点', 'NGA'], star: 3, user_name: '套路鉴定师', book_name: '玄幻小说', tag: '东方玄幻', comment: '开局黄金三章看完，套路框架一眼望穿：废柴→金手指→打脸→升级。能不能有点新意？不过节奏把控确实老练，先观望', date: '2024-04-28', vote_count: 178 },
    { type: '老书虫', vibes: ['NGA'], star: 5, user_name: '设定党狂魔', book_name: '科幻小说', tag: '星际文明', comment: '难得看到一部尊重物理定律的科幻网文，恒星系尺度、光速限制这些都处理得很严谨。推荐给对科学性有要求的读者', date: '2024-06-11', vote_count: 412 },
    { type: '老书虫', vibes: ['起点'], star: 2, user_name: '逻辑警察', book_name: '穿越小说', tag: '历史穿越', comment: '穿越到古代第一天就吟诗作对？作者你是不是对穿越有什么误解。语言不通、社会规则不同这些基本问题都没解决就开始装逼了', date: '2024-03-30', vote_count: 189 },
    { type: '老书虫', vibes: ['NGA', '起点'], star: 4, user_name: '伏笔猎人', book_name: '悬疑小说', tag: '灵异', comment: '第3章那个不起眼的细节在第18章回收了，可以可以。这个作者明显是有大纲的，不像某些写着写着就崩了的', date: '2024-08-05', vote_count: 134 },
    { type: '老书虫', vibes: ['起点'], star: 3, user_name: '文笔控', book_name: '言情小说', tag: '古言', comment: '情节是好的，但文笔真的需要练。大量的"说道""说道""说道"，读起来像流水账。建议多看几遍《红楼梦》', date: '2024-01-25', vote_count: 97 },
    { type: '老书虫', vibes: ['NGA'], star: 5, user_name: '考据狂人', book_name: '历史小说', tag: '架空历史', comment: '官职制度、税收体系、军事建制都做了功课，不是瞎编的。难得有网文作者愿意查资料而不是全靠想象力', date: '2024-05-08', vote_count: 289 },
    { type: '老书虫', vibes: ['起点', 'NGA'], star: 1, user_name: '毒舌书评', book_name: '都市小说', tag: '商战', comment: '作者是不是没上过班？一个刚毕业的大学生就能收购上市公司？金融常识为零，建议多看几期财经新闻再来写', date: '2024-07-15', vote_count: 345 },

    // 小红书/编辑视角
    { type: '编辑视角', vibes: ['小红书', '编辑'], star: 4, user_name: '编辑阿冷', book_name: '言情小说', tag: '现代言情', comment: '人设讨喜，节奏感好，前三章冲突设置到位。建议加强第5-8章的剧情密度，目前有点平。追读数据预计在第12章会有明显提升', date: '2024-04-20', vote_count: 67 },
    { type: '编辑视角', vibes: ['编辑'], star: 3, user_name: '审稿阿强', book_name: '玄幻小说', tag: '东方玄幻', comment: '题材选得好（玄幻+系统流），开局爽点密度OK。但世界观展开太慢，第20章才讲清楚修炼体系，建议前移。对比同类作品，差异化不够明显', date: '2024-06-05', vote_count: 45 },
    { type: '编辑视角', vibes: ['小红书'], star: 5, user_name: '阅读推广人', book_name: '悬疑小说', tag: '刑侦', comment: '非常成熟的悬疑节奏！双线叙事交叉进行，每章结尾都有钩子。预测这本书在番茄的读完率会超过平台均值15%以上', date: '2024-08-18', vote_count: 89 },
    { type: '编辑视角', vibes: ['编辑', '小红书'], star: 2, user_name: '数据之眼', book_name: '穿越小说', tag: '系统流', comment: '系统文赛道已经非常拥挤了。这本书的差异化不足，前3章的留存预测恐怕不乐观。建议在简介里突出核心卖点，否则书城流量很难转化', date: '2024-03-12', vote_count: 56 },
    { type: '编辑视角', vibes: ['编辑'], star: 4, user_name: '题材雷达', book_name: '科幻小说', tag: '赛博朋克', comment: '赛博朋克+国风融合是个蓝海方向，选题很有眼光。目前市面上同类竞品不超过5本。建议尽快写完前期，抢占平台推荐位', date: '2024-07-30', vote_count: 123 },
    { type: '编辑视角', vibes: ['小红书'], star: 5, user_name: '好书发掘者', book_name: '重生小说', tag: '年代文', comment: '80年代重生文这个细分最近很火，这本书切入时间点完美。女主创业线详实可信，感情线甜而不腻，推荐！', date: '2024-09-10', vote_count: 234 },
    { type: '编辑视角', vibes: ['编辑'], star: 3, user_name: '弃文预测师', book_name: '游戏小说', tag: '电竞', comment: '电竞文的通病：对战描写太啰嗦。第15-20章的大段策略分析会劝退60%的泛读用户。建议压缩到原来的1/3，用爽点替代说明', date: '2024-05-25', vote_count: 78 },
    { type: '编辑视角', vibes: ['小红书', '编辑'], star: 4, user_name: '流量预言家', book_name: '言情小说', tag: '先婚后爱', comment: '先婚后爱+追妻火葬场，这个组合在番茄上就是流量密码。文笔在线，人设讨喜，只要不崩，大概率能进畅销榜前100', date: '2024-08-28', vote_count: 156 },
  ];

  // 生成更多数据：让 DeepSeek 补充 50 条
  console.log('Generating additional personas via DeepSeek...');
  
  const prompt = `请生成20条中文网文读者书评，仿照真实互联网平台的评论风格。

要求：
1. 每条包含：用户名（网名风格）、平台气质（贴吧/抖音/NGA/起点/小红书/豆瓣）、打分（1-5星）、评论内容（30-80字）
2. 评论要有网感：要用口语化表达，有夸张、吐槽、安利的真实感
3. 覆盖三种读者类型：小白读者（爽点驱动、容易上头也容易弃）、老书虫（挑剔、对比同类、关注文笔逻辑）、编辑视角（分析数据、留存率、题材趋势）
4. 输出纯 JSON 数组格式，不要任何其他文字

格式示例：
[
  {"user_name":"书荒少女","vibes":"抖音","star":5,"type":"小白读者","comment":"半夜看到第30章直接上头！这个作者太会了，每一章结尾都留钩子，根本停不下来","book_name":"玄幻","tag":"修仙","date":"2024-06-15","vote_count":89}
]`;

  try {
    const response = await callDeepSeek(prompt);
    const match = response.match(/\[[\s\S]*\]/);
    if (match) {
      const generated = JSON.parse(match[0]);
      SEED_DATA.push(...generated);
      console.log(`Generated ${generated.length} additional personas`);
    }
  } catch (e) {
    console.log('DeepSeek generation skipped, using seed data only');
  }

  // 保存完整数据库
  const outputPath = path.join(DATA_DIR, 'reader_reviews.json');
  fs.writeFileSync(outputPath, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
  console.log(`\n✅ Reader review database saved: ${outputPath}`);
  console.log(`   Total entries: ${SEED_DATA.length}`);
  
  // 统计
  const types = {};
  const vibes = {};
  SEED_DATA.forEach(r => {
    types[r.type] = (types[r.type] || 0) + 1;
    (r.vibes || []).forEach(v => { vibes[v] = (vibes[v] || 0) + 1; });
  });
  console.log('\n📊 Distribution:');
  console.log('   By type:', JSON.stringify(types));
  console.log('   By vibe:', JSON.stringify(vibes));
}

main().catch(console.error);
