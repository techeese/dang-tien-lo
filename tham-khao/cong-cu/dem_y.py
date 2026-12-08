#!/usr/bin/env python3
"""Đếm xem một ý tưởng có ở bao nhiêu game tu tiên đã xác nhận trong kho (dò từ khóa bằng ripgrep).
Một game được tính là "có" khi các tệp của nó nhắc tới ý đó từ 3 lần trở lên, đúng ngưỡng của rut-ra/tan-suat-he-thong.md.
Chạy: python3 -I dem_y.py <thư mục kho tham khảo> [tệp json ghi kết quả] [tệp json danh sách ý]
Danh sách ý là một mảng các mục {ma, ten, mau}; tệp kết quả của lần chạy trước dùng lại làm danh sách ý được. Không đưa thì đếm tám ý của bản 0.6.
Chỉ đọc chữ trong ma-nguon/, không chạy gì trong đó."""
import collections, json, os, subprocess, sys

R = sys.argv[1]
SRC = os.path.join(R, 'ma-nguon')
T = 3
Y = [  # mã, tên, mẫu tìm (Trung | Việt | Anh)
    ('nhieu_ket_cuc', 'Nhiều kết cục', r'多结局|多重结局|结局分支|不同结局|真结局|隐藏结局|nhiều kết cục|nhiều kết thúc|đa kết cục|kết cục ẩn|multiple endings|true ending|hidden ending'),
    ('truyen_ky', 'Truyện ký, tiểu sử, biên niên tự chép', r'传记|生平|年谱|编年史|大事记|修仙录|人生记录|truyện ký|tiểu sử|biên niên|niên biểu|chronicle|biography|life log|life story'),
    ('cot_truyen_chuong', 'Cốt truyện chia chương, hồi', r'主线剧情|主线任务|剧情章节|第[一二三四五六七八九十]章|cốt truyện chính|chương truyện|hồi truyện|main story|story chapter|main quest'),
    ('lua_chon_nhanh', 'Lựa chọn rẽ nhánh, thiện ác, chính tà', r'善恶值|善恶|正邪|剧情选择|分支选择|剧情分支|道心选择|thiện ác|chính tà|lựa chọn cốt truyện|rẽ nhánh cốt truyện|moral choice|story choice|story branch'),
    ('di_san_qua_doi', 'Di sản mang qua các đời', r'轮回点|前世记忆|转世继承|继承前世|传承点|轮回加成|转生加成|轮回天赋|di sản tiền kiếp|kế thừa kiếp trước|ký ức tiền kiếp|điểm luân hồi|new game\+|new game plus|prestige bonus|legacy point'),
    ('tan_hon_khi_linh', 'Tàn hồn, khí linh (phần lớn chỉ là chi tiết trong lời văn)', r'残魂|老爷爷|戒指里的|器灵|tàn hồn|lão gia gia|khí linh|remnant soul|ring grandpa'),
    ('chuoi_su_kien', 'Chuỗi sự kiện nhiều bước', r'连锁事件|事件链|后续事件|连续事件|奇遇链|chuỗi sự kiện|chuỗi kỳ ngộ|sự kiện nối tiếp|event chain|follow-up event|chained event'),
    ('nhiem_vu_han_gio', 'Nhiệm vụ, sự kiện có hạn giờ', r'限时任务|任务期限|任务过期|过期失效|限时事件|nhiệm vụ giới hạn thời gian|nhiệm vụ hết hạn|có thời hạn|timed quest|quest expire|time-limited'),
]
if len(sys.argv) > 3:
    d = json.load(open(sys.argv[3], encoding='utf8'))
    Y = [(x['ma'], x['ten'], x['mau']) for x in (d['y'] if isinstance(d, dict) else d)]
q = json.load(open(os.path.join(R, 'rut-ra/quet.json'), encoding='utf8'))
ver = {r['slug'] for r in q if r.get('la_game')}
out = {'nguong': T, 'so_game': len(ver), 'y': []}
for code, name, pat in Y:
    p = subprocess.run(['rg', '-i', '-c', '--no-messages', '--no-ignore', '--hidden', '-e', pat, '.'], cwd=SRC, capture_output=True, text=True, errors='replace')
    cnt = collections.Counter(); best = {}
    for line in p.stdout.splitlines():
        path, _, n = line.rpartition(':')
        if not n.isdigit():
            continue
        slug = path.lstrip('./').split('/', 1)[0]
        cnt[slug] += int(n)
        if int(n) > best.get(slug, (0, ''))[0]:
            best[slug] = (int(n), path.lstrip('./').split('/', 1)[1] if '/' in path.lstrip('./') else '')
    have = sorted((s for s in ver if cnt[s] >= T), key=lambda s: -cnt[s])
    out['y'].append({'ma': code, 'ten': name, 'mau': pat, 'so': len(have), 'phan_tram': round(100 * len(have) / len(ver)), 'kho_nhieu_nhat': [[s, cnt[s], best[s][1]] for s in have[:12]]})
    print(f'{name:45s} {len(have):4d} / {len(ver)}  = {100 * len(have) / len(ver):.0f}%')
if len(sys.argv) > 2:
    json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
