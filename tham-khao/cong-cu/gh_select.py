#!/usr/bin/env python3
"""Chọn kho để tải từ danh sách ứng viên. Dùng: python3 gh_select.py <thư mục github>
Ra: chon.json (mỗi kho có 'hang' 1|2 và 'ly_do')."""
import json, re, sys, os

G = sys.argv[1]
d = json.load(open(os.path.join(G, 'ung-vien.json'), encoding='utf8'))

STRONG = re.compile(r'修仙|修真|仙侠|仙俠|xiuxian|xiu[- _]xian|xianxia|tu[ -_]?ti[eê]n|tiên hiệp|tien[ -_]?hiep|tu chân|渡劫|宗门|宗門|仙途|仙路|飞升|飛升|凡人修|问道|問道|仙门|炼气|筑基|金丹|元婴|灵根|靈根|道友|蛊真人|cultivation[- ]?(sim|idle|game|rpg|world|sandbox)|idle[- ]cultivation|immortal[- ]cultivat|cultivator|qi refin|nascent soul|golden core|dao\b', re.I)
WUXIA = re.compile(r'武侠|武俠|wuxia|江湖|kiếm hiệp|kiem hiep|võ lâm|jianghu|金庸|mud\b|lpmud|fluffos', re.I)
GAME = re.compile(r'游戏|遊戲|game|文字|放置|挂机|掛機|idle|模拟器|模擬器|simulat|mud|rpg|插件|plugin|\bbot\b|机器人|adventure|roguelike|rogue|肉鸽|卡牌|unity|godot|cocos|小程序|phaser|pixi|clicker|incremental|trò chơi|tro choi|玩家|存档|sandbox|沙盒|mod\b|模组|经营|养成|冒险|人生重开|mmorpg|网页|html5', re.I)
BAD = re.compile(r'dictator|propaganda|政宣|王沪宁|中共|共产|习近平|法轮|lewd|fenoxo|\bCoCX?\b|adult|nsfw|18\+|色情|proxifier|cobalt|x86|mycodo|面试|小说下载|爬虫|crawler|spider|scraper|novel[- ]?(api|reader|download|crawl)|epub|翻译|translat|\bmtl\b|阅读器|书籍|\bbooks?\b|\bskill\b|提示词|prompt|comfyui|分镜|壁纸|wallpaper|latex|slam|ros2|采购|culture media|microbial|farming|agricult|hydropon|仙剑|pal3|sdlpal|仙境传说|rathena|ragnarok|hoyoplay|genshin|原神|私服|破解|反编译|decompil|crack|cheat|外挂|辅助|自动化助手|auto[- ]|\bauto\b|脚本|jx linux|base server|offline • |毕业设计|课程设计|背单词|词书|donghua|anime|stream|小说|truyện|dịch|theme\b|工时|看板|学习通|blockchain|区块链|全链|testnet|token|nft|web3|投资|trading', re.I)
EXTRA = {  # thêm tay: không khớp bộ lọc nhưng đáng có
    '4thfever/cultivation-world-simulator': 'mô phỏng thế giới tu tiên bằng tác tử AI, sát với bản 0.5',
    'hythl0day/random_chinese_fantasy_names': 'bộ sinh tên người, đạo hiệu, địa danh, môn phái, pháp bảo',
    'Lizhenghe-Chen/fanren-wiki': 'đồ thị nhân vật, đan dược, pháp bảo, cảnh giới của một bộ truyện lớn',
    'iguanacore/acs-modding-guide-iguana': 'tài liệu mod của Amazing Cultivation Simulator: lộ cấu trúc hệ thống',
    'maofun1992/AmazingCultivationSimulatorGuide': 'cẩm nang chơi Amazing Cultivation Simulator',
    'mmdi1/yundingxx-game': 'tài liệu game Vân Đỉnh Tu Tiên: tân thủ, tổng quan, vật phẩm',
    'zblcving9-gif/xianxia-AI-town-AI-': 'NPC tự quyết định bằng mô hình ngôn ngữ, NPC ngang quyền người chơi',
    'zblcving9-gif/npc-decision-powered-by-LLM-xi': 'bản tóm tắt dự án thị trấn tu tiên AI',
}
BLOCK = {'techeese/dang-tien-lo', 'fluffos/mudlibs', 'Ormael13/CoCX', 'wrj2wmy/xiaworld', 'CultureBotAI/CultureMech'}

out = []
for r in d:
    n = r['full_name']
    if n in BLOCK or r['fork']:
        continue
    t = ' '.join([n, r['description'] or '', ' '.join(r['topics'] or [])])
    if n in EXTRA:
        out.append(dict(r, hang=1, ly_do=EXTRA[n])); continue
    if BAD.search(t):
        continue
    strong, wux, game = bool(STRONG.search(t)), bool(WUXIA.search(t)), bool(GAME.search(t))
    if not (strong or wux) or not (game or strong and r['stargazers_count'] >= 5):
        continue
    if not strong and r['stargazers_count'] < 3:      # võ hiệp thuần thì chỉ lấy kho có người để ý
        continue
    vn = bool(re.search(r'[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]', t))
    hang = 1 if (r['stargazers_count'] >= 2 or vn) else 2
    out.append(dict(r, hang=hang, ly_do=('tiếng Việt' if vn else 'có sao' if hang == 1 else 'đuôi dài')))

out.sort(key=lambda r: (r['hang'], -r['stargazers_count']))
json.dump(out, open(os.path.join(G, 'chon.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
h1 = [r for r in out if r['hang'] == 1]
print('chọn', len(out), '| hạng 1:', len(h1), '| hạng 2:', len(out) - len(h1), '| tiếng Việt:', sum(1 for r in out if r['ly_do'] == 'tiếng Việt'))
print('tổng dung lượng kho hạng 1 theo GitHub (gồm cả lịch sử):', sum(r['size'] for r in h1) // 1024, 'MB | hạng 2:', sum(r['size'] for r in out if r['hang'] == 2) // 1024, 'MB')
