#!/usr/bin/env python3
"""Quét kho mã nguồn đã tải bằng ripgrep: kho nào đúng là game tu tiên, có hệ thống gì, dùng thang cảnh giới nào.
Chỉ ĐỌC tệp như dữ liệu, không chạy gì trong đó. Chạy: python3 -I corpus_rg.py <thư mục kho tham khảo>
Ra: rut-ra/quet.json (mỗi kho một bản ghi)."""
import json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = sys.argv[1]
SRC, OUT = os.path.join(ROOT, 'ma-nguon'), os.path.join(ROOT, 'rut-ra')
os.makedirs(OUT, exist_ok=True)

ZH_MAIN = ['炼气', '练气', '筑基', '金丹', '结丹', '元婴', '化神', '炼虚', '合体', '大乘', '渡劫']
ZH_WIDE = ZH_MAIN + ['凝气', '聚气', '引气', '练虚', '返虚', '出窍', '分神', '洞虚', '辟谷', '开光', '融合', '心动', '灵寂', '旋照', '炼体', '锻体', '淬体',
                     '结晶', '炼神', '还虚', '合道', '真仙', '金仙', '地仙', '天仙', '玄仙', '仙王', '仙尊', '仙帝', '大罗', '太乙', '准圣', '圣人', '道祖', '散仙', '人仙', '飞升', '登仙']
VI_MAIN = ['luyện khí', 'trúc cơ', 'kim đan', 'kết đan', 'nguyên anh', 'hóa thần', 'hoá thần', 'luyện hư', 'hợp thể', 'đại thừa', 'độ kiếp']
VI_WIDE = VI_MAIN + ['ngưng khí', 'tụ khí', 'dẫn khí', 'phản hư', 'xuất khiếu', 'phân thần', 'luyện thể', 'đoán thể', 'luyện thần', 'hợp đạo', 'chân tiên', 'kim tiên',
                     'địa tiên', 'thiên tiên', 'huyền tiên', 'tiên vương', 'tiên tôn', 'tiên đế', 'đại la', 'thái ất', 'chuẩn thánh', 'thánh nhân', 'đạo tổ', 'tán tiên', 'nhân tiên', 'phi thăng']
EN_MAIN = [r'qi (?:refin\w+|condens\w+|gather\w+)', r'foundation (?:establish\w+|build\w+)', r'(?:golden core|core formation)', r'nascent soul',
           r'(?:spirit sever\w+|soul formation|deity transformation|soul transformation|divine transformation)', r'void (?:refin\w+|tribulation|return\w+)',
           r'(?:body integration|unity stage|integration stage)', r'(?:mahayana|great ascension|great vehicle)', r'(?:tribulation (?:transcend\w+|cross\w+)|transcend\w* tribulation)']

F = {  # hệ thống: mẫu nhận biết bằng tiếng Trung | Anh | Việt
    'linh_can': r'灵根|靈根|spirit(?:ual)?[ _-]?root|linh căn',
    'thien_kiep': r'渡劫|天劫|雷劫|tribulation|thiên kiếp|lôi kiếp|độ kiếp',
    'luyen_dan': r'炼丹|丹药|丹方|丹炉|alchem|\bpills?\b|luyện đan|đan dược|đan phương',
    'luyen_khi_cu': r'炼器|锻造|强化装备|法宝|forg(?:e|ing)|artifact|luyện khí sư|pháp bảo',
    'cong_phap': r'功法|心法|神通|秘籍|cultivation (?:technique|method|manual)|công pháp|tâm pháp|thần thông',
    'tong_mon': r'宗门|门派|宗門|\bsects?\b|tông môn|môn phái',
    'de_tu': r'弟子|徒弟|收徒|discipl|đệ tử|thu đồ',
    'bi_canh': r'秘境|副本|遗迹|secret realm|mystic realm|dungeon|bí cảnh|phó bản',
    'dong_phu': r'洞府|cave (?:abode|dwelling)|động phủ',
    'linh_dien': r'灵田|药园|灵植|种植|herb garden|spirit(?:ual)? field|linh điền|dược viên',
    'linh_thu': r'灵宠|灵兽|坐骑|宠物|spirit beast|\bpets?\b|linh thú|linh sủng|thú cưỡi',
    'dao_lu': r'道侣|双修|dao companion|dual cultivat|đạo lữ|song tu',
    'quan_he_npc': r'好感|亲密度|恩怨|仇人|仇恨值|结交|结拜|affinity|favorab|relationship|friendship|hảo cảm|ân oán|kết giao|kết bái',
    'bang_xep_hang': r'排行榜|天骄榜|榜单|风云榜|leaderboard|\branking|bảng xếp hạng|thiên kiêu',
    'ty_thi': r'切磋|斗法|比试|擂台|论剑|\bpvp\b|\bduel|\barena|tỷ thí|lôi đài|luận kiếm',
    'cuop_boc': r'打劫|抢劫|截杀|夺宝|\brob(?:bery|bing)\b|ambush|phục kích',
    'ky_ngo': r'奇遇|机缘|随机事件|encounter|random event|kỳ ngộ|cơ duyên',
    'cot_truyen': r'剧情|主线|storyline|main quest|\bchapter|cốt truyện',
    'nhiem_vu': r'任务|悬赏|\bquests?\b|bounty|nhiệm vụ|treo thưởng',
    'luan_hoi': r'轮回|转世|转生|重修|reincarnat|rebirth|prestige|luân hồi|chuyển sinh|chuyển thế',
    'tho_nguyen': r'寿元|寿命|阳寿|大限|lifespan|life span|longevity|thọ nguyên|tuổi thọ',
    'tam_ma': r'心魔|走火入魔|inner demon|heart demon|qi deviation|tâm ma|tẩu hỏa nhập ma',
    'ngo_dao': r'悟道|感悟|法则|顿悟|comprehen|enlighten|dao law|ngộ đạo|pháp tắc|đốn ngộ',
    'offline': r'离线收益|离线挂机|离线奖励|离线修炼|offline (?:gain|progress|reward|earning|cultivat)|treo máy',
    'cho_bua': r'坊市|拍卖|交易行|集市|商店|auction|marketplace|\bshop|đấu giá|phường thị|cửa hàng',
    'dao_lo': r'剑修|体修|丹修|阵修|符修|法修|sword cultivat|body cultivat|kiếm tu|thể tu|đan tu|trận tu',
    'tran_phu': r'阵法|符箓|符咒|\bformation|talisman|trận pháp|phù lục',
    'thanh_tuu': r'成就|achievement|thành tựu',
    'gacha': r'抽卡|十连|抽奖|\bgacha',
    'diem_danh': r'签到|每日任务|daily (?:login|sign|quest|reward)|điểm danh',
    'boss_the_gioi': r'世界boss|world boss|boss thế giới',
    'ai_llm': r'大模型|\bLLM\b|openai|deepseek|\bGPT\b|ollama|通义|文心',
    'nhan_qua': r'因果|功德|业力|善恶|气运|karma|\bmerit|nhân quả|công đức|khí vận',
    'the_chat': r'体质|血脉|天赋|命格|constitution|bloodline|\btalents?\b|thể chất|huyết mạch|thiên phú|mệnh cách',
    'tuoi_gia_chet': r'坐化|陨落|寿尽|身死道消|die of old age|tọa hóa|thân tử đạo tiêu',
    'npc_tu_song': r'npc.{0,40}(?:修炼|突破|境界|自主|行动|决策)|(?:修炼|突破|自主|决策).{0,40}npc|npc.{0,30}(?:cultivat|breakthrough|autonom|decision)|world simulat',
    'gia_toc': r'家族|后代|子嗣|\bclan\b|gia tộc|hậu duệ',
    'ban_do': r'地图|大陆|探索|历练|游历|world map|explor|bản đồ|lịch luyện',
}

def rg_counts(pat):
    """trả về {đường dẫn tệp: số lần khớp}"""
    r = subprocess.run(['rg', '--count-matches', '-i', '--no-ignore', '--hidden', '--no-messages', '-j', '1', '-e', pat, SRC], capture_output=True)
    out = {}
    for line in r.stdout.split(b'\n'):
        if not line: continue
        p, _, n = line.rpartition(b':')
        try: out[p.decode('utf8', 'replace')] = int(n)
        except ValueError: pass
    return out

def slug_rel(p):
    rel = os.path.relpath(p, SRC); s, _, rest = rel.partition(os.sep)
    return s, rest

t0 = time.time()
jobs = [('f:' + k, v) for k, v in F.items()] + [('zh:' + t, t) for t in ZH_MAIN] + [('vi:' + t, t) for t in VI_MAIN] + [('en:%d' % i, t) for i, t in enumerate(EN_MAIN)]
with ThreadPoolExecutor(2) as ex:
    res = dict(zip([j[0] for j in jobs], ex.map(lambda j: rg_counts(j[1]), jobs)))
print('rg xong %d lượt trong %.0f giây' % (len(jobs), time.time() - t0), flush=True)

slugs = sorted(x for x in os.listdir(SRC) if os.path.isdir(os.path.join(SRC, x)))
recs = {s: {'slug': s, 'feat': {}, 'feat_tep': {}, 'zh_main': set(), 'vi_main': set(), 'en_main': set()} for s in slugs}
fz, fv = {}, {}          # tệp -> tập tên cảnh giới chính có trong tệp
for key, cnt in res.items():
    kind, _, name = key.partition(':')
    for p, n in cnt.items():
        s, rel = slug_rel(p)
        r = recs.get(s)
        if r is None: continue
        if kind == 'f':
            r['feat'][name] = r['feat'].get(name, 0) + n
            lst = r['feat_tep'].setdefault(name, []); lst.append((n, rel)); lst.sort(reverse=True); del lst[3:]
        elif kind == 'zh': r['zh_main'].add(name); fz.setdefault(p, set()).add(name)
        elif kind == 'vi': r['vi_main'].add(name); fv.setdefault(p, set()).add(name)
        else: r['en_main'].add(name)

RE_ZH_WIDE = re.compile('|'.join(sorted(ZH_WIDE, key=len, reverse=True)))
RE_VI_WIDE = re.compile('|'.join(sorted(VI_WIDE, key=len, reverse=True)), re.I)
VI_CH = re.compile(r'[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]', re.I)
ZH_CH = re.compile('[一-鿿]')

def ladder(path, rx):
    try:
        with open(path, 'rb') as f: t = f.read(900_000).decode('utf8', 'replace')
    except OSError: return []
    seen, order = set(), []
    for m in rx.finditer(t):
        x = m.group(0).lower()
        if x not in seen: seen.add(x); order.append(x)
    return order[:30]

def best_ladder(fmap, rx):
    by = {}
    for p, terms in fmap.items():
        if len(terms) >= 5:
            s, rel = slug_rel(p); by.setdefault(s, []).append((-len(terms), os.path.getsize(p) if os.path.exists(p) else 0, p))
    out = {}
    for s, lst in by.items():
        lst.sort(); best = []
        for _, _, p in lst[:3]:
            o = ladder(p, rx)
            if len(o) > len(best): best, src = o, os.path.relpath(p, os.path.join(SRC, s))
        if best: out[s] = (best, src)
    return out

lz, lv = best_ladder(fz, RE_ZH_WIDE), best_ladder(fv, RE_VI_WIDE)
for s, r in recs.items():
    d = os.path.join(SRC, s)
    r['tep'] = sum(len(fn) for _, _, fn in os.walk(d))
    readme = ''
    for x in sorted(os.listdir(d)):
        if x.lower().startswith('readme') and os.path.isfile(os.path.join(d, x)):
            try:
                with open(os.path.join(d, x), 'rb') as f: readme = f.read(20000).decode('utf8', 'replace')
            except OSError: pass
            break
    r['readme'] = readme[:2500]; r['readme_dai'] = len(readme)
    r['zh'] = len(ZH_CH.findall(readme)); r['vi'] = len(VI_CH.findall(readme))
    r['zh_main'] = sorted(r['zh_main']); r['vi_main'] = sorted(r['vi_main']); r['en_main'] = len(r['en_main'])
    r['thang_zh'], r['thang_zh_tep'] = lz.get(s, ([], ''))
    r['thang_vi'], r['thang_vi_tep'] = lv.get(s, ([], ''))
json.dump(list(recs.values()), open(os.path.join(OUT, 'quet.json'), 'w', encoding='utf8'), ensure_ascii=False)
print('đã quét %d kho trong %.0f giây' % (len(recs), time.time() - t0))
