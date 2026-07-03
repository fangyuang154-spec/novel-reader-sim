"""
批量生成起点风格读者评论语料库
通过 DeepSeek API 按「读者类型 × 题材 × 平台 vibe」组合批量生成
"""

import json
import os
import sys
import time
import random
from pathlib import Path

# 检查并安装依赖
try:
    import requests
except ImportError:
    print("正在安装 requests...")
    os.system(f"{sys.executable} -m pip install requests -q")
    import requests

# 阿里云百炼 (DashScope) API 配置
API_KEY = os.environ.get("DASHSCOPE_API_KEY", os.environ.get("AI_API_KEY", ""))
BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"
MODEL = "qwen-plus"

# 路径
PROJECT_ROOT = Path(__file__).parent.parent
DATA_DIR = PROJECT_ROOT / "data"
OUTPUT_FILE = DATA_DIR / "reader_reviews.json"

# ======== 生成任务矩阵 ========
READER_TYPES = ["小白读者", "老书虫", "编辑视角"]

GENRES = [
    "玄幻", "都市", "仙侠", "科幻", "悬疑灵异", "历史架空",
    "游戏异界", "现代言情", "古言", "穿越", "重生", "末世", "无限流",
    "西幻", "武侠", "电竞", "年代文", "奇幻"
]

# 每种读者类型对应的平台 vibe
TYPE_VIBES = {
    "小白读者": [["起点"], ["贴吧"], ["起点", "贴吧"], ["起点", "抖音"], ["贴吧", "抖音"]],
    "老书虫": [["起点", "NGA"], ["NGA"], ["起点"], ["豆瓣"], ["起点", "NGA", "豆瓣"]],
    "编辑视角": [["起点"], ["起点", "小红书"], ["编辑"], ["起点", "编辑"]],
}

def call_deepseek(system_prompt: str, user_message: str, temperature: float = 0.85) -> str:
    """调用 DeepSeek API"""
    resp = requests.post(
        f"{BASE_URL}/chat/completions",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {API_KEY}",
        },
        json={
            "model": MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            "temperature": temperature,
            "max_tokens": 4096,
        },
        timeout=120,
    )
    if resp.status_code != 200:
        raise Exception(f"API 错误 {resp.status_code}: {resp.text}")
    return resp.json()["choices"][0]["message"]["content"]


def parse_reviews(text: str) -> list[dict]:
    """从 AI 回复中提取 JSON 数组"""
    # 尝试直接解析
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 尝试提取 ```json ... ``` 块
    import re
    m = re.search(r'```(?:json)?\s*\n?([\s\S]*?)\n?```', text)
    if m:
        try:
            return json.loads(m.group(1))
        except json.JSONDecodeError:
            pass

    # 尝试找到 [ ... ] 块
    m = re.search(r'\[\s*\{[\s\S]*\}\s*\]', text)
    if m:
        try:
            return json.loads(m.group(0))
        except json.JSONDecodeError:
            pass

    print(f"[WARN] 无法解析 AI 回复，返回空列表。原始内容前200字: {text[:200]}")
    return []


def generate_batch(reader_type: str, genre: str, vibes: list[str], count: int = 10) -> list[dict]:
    """生成一批同类型+同题材的评论"""

    vibe_str = "、".join(vibes)
    type_desc = {
        "小白读者": "追书全靠爽感，评论直白口语化，喜欢就说「上头」「太爽了」「好甜」，讨厌就说「太水了」「弃了弃了」，用网络流行语，偶尔带emoji",
        "老书虫": "阅龄8年+，评论有理有据，会指出设定漏洞、文笔问题、套路痕迹，也懂得欣赏好作品，评论偏长，带分析味",
        "编辑视角": "从数据、商业、推荐位角度点评，关注追读率、留存、选题差异化和市场竞争力，用语专业但不装逼",
    }

    system_prompt = f"""你是一个{reader_type}，注册起点中文网多年，每天都在书评区、本章说活跃发言。
你的评论风格：{type_desc[reader_type]}
你现在刚看完一本{genre}类网文，正要去评论区/本章说留下你的真实感受。

输出要求：
- 输出纯 JSON 数组，不要加任何解释文字，不要用 markdown 代码块
- 每条评论是一个对象，字段：user_name（有记忆点的网名，不超过8字）、vibes（数组，只能从[{vibe_str}]中选）、star（1-5）、type（固定"{reader_type}"）、comment（30-80字的真实评论，口语化，像刚看完随手写的）、book_name（"{genre}"的变体）、tag（1-3字的标签，如"退婚流""战力崩坏""女强"）、date（2024-2025年的随机日期）、vote_count（5-500的随机整数）
- 必须生成正好{count}条，每条都是独立读者，想法不同
- 评论必须像真实读者刚看完后的随手发言，不是书评模板，要有错别字口语化的感觉但不出戏
- 同一个人不能评论两条"""

    user_message = f"""请生成 {count} 条 {genre} 题材的真实起点评论区风格评论。
每条评论来自一个独立的 {reader_type}，刚看完这本{genre}书后的真实反应。
平台氛围：{vibe_str}
{"评论要短平快、带情绪、带网络流行语" if reader_type == "小白读者" else ""}
{"评论要有分析深度、能指出具体问题或优点" if reader_type == "老书虫" else ""}
{"评论要从商业和数据角度出发，关注市场表现" if reader_type == "编辑视角" else ""}
输出纯JSON数组，不要markdown包裹。"""

    print(f"  [生成] {reader_type} × {genre} @ {vibe_str}...", end="", flush=True)
    try:
        raw = call_deepseek(system_prompt, user_message, temperature=0.88)
        reviews = parse_reviews(raw)
        # 字段规范化
        for r in reviews:
            if "type" not in r:
                r["type"] = reader_type
            if isinstance(r.get("vibes"), str):
                r["vibes"] = [r["vibes"]]
            if "vibes" not in r or not r["vibes"]:
                r["vibes"] = vibes.copy()
        print(f" ✓ 生成 {len(reviews)} 条")
        return reviews
    except Exception as e:
        print(f" ✗ 失败: {e}")
        return []


def main():
    print("=" * 60)
    print("起点风格读者评论语料批量生成")
    print(f"目标: 约 200-300 条新评论")
    print(f"API: Aliyun 百炼 qwen-plus")
    print("=" * 60)

    all_reviews = []

    # 先加载已有的
    if OUTPUT_FILE.exists():
        existing = json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))
        print(f"\n已有语料: {len(existing)} 条")
        existing_usernames = {r.get("user_name", "") for r in existing}
        existing_comments = {r.get("comment", "") for r in existing}
    else:
        existing = []
        existing_usernames = set()
        existing_comments = set()
        print("\n无已有语料，从头生成")

    batch_num = 0

    # 策略: 每个 reader_type × 每个 genre 随机选 vibes 组合，生成 8-12 条
    # 覆盖 3 × 17 = 51 种组合，但精简为每种 type 取 10-12 个 genre
    for reader_type in READER_TYPES:
        # 每个类型选 10-12 个题材
        type_genres = random.sample(GENRES, min(12, len(GENRES)))
        for genre in type_genres:
            vibes_pool = TYPE_VIBES[reader_type]
            vibes = random.choice(vibes_pool)
            count = random.randint(8, 12)

            batch_num += 1
            print(f"\n[批次 {batch_num}] ", end="")
            new_reviews = generate_batch(reader_type, genre, vibes, count)

            added = 0
            for r in new_reviews:
                if r.get("comment") in existing_comments:
                    continue
                if r.get("user_name") in existing_usernames:
                    # 加后缀避免重名
                    r["user_name"] = r["user_name"] + str(random.randint(0, 99))
                existing_comments.add(r.get("comment", ""))
                existing_usernames.add(r.get("user_name", ""))
                all_reviews.append(r)
                added += 1

            print(f"  有效新增: {added} 条 | 累计: {len(all_reviews)} 条")

            # 休息一下避免被限流
            time.sleep(1.5 + random.random() * 2)

    # 合并已有 + 新增
    merged = existing + all_reviews
    print(f"\n{'=' * 60}")
    print(f"汇总: 已有 {len(existing)} + 新增 {len(all_reviews)} = 合计 {len(merged)} 条")

    # 按 type 分类统计
    from collections import Counter
    type_counts = Counter(r.get("type", "未知") for r in merged)
    vibe_counts = Counter(v for r in merged for v in r.get("vibes", []))

    print(f"\n读者类型分布:")
    for t, c in type_counts.most_common():
        print(f"  {t}: {c} 条")
    print(f"\n平台分布 (Top 10):")
    for v, c in vibe_counts.most_common(10):
        print(f"  {v}: {c} 条")

    # 写回文件
    OUTPUT_FILE.write_text(
        json.dumps(merged, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\n✅ 已写入: {OUTPUT_FILE}")
    print(f"文件大小: {OUTPUT_FILE.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
