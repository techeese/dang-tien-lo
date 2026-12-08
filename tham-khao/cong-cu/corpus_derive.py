#!/usr/bin/env python3
"""Từ rut-ra/quet.json dựng mọi bảng dẫn xuất, dùng CHUNG một định nghĩa "game tu tiên đã xác nhận".
Chạy: python3 -I corpus_derive.py <thư mục kho tham khảo>"""
import json, os, re, sys, collections

R = sys.argv[1]; SRC = os.path.join(R, 'ma-nguon')
q = json.load(open(R + '/rut-ra/quet.json', encoding='utf8'))
sel = {r['full_name'].replace('/', '__'): r for r in json.load(open(R + '/github/chon.json', encoding='utf8'))}
man = {x[:-5]: json.load(open(os.path.join(R, 'github/bien-ban', x), encoding='utf8')) for x in os.listdir(R + '/github/bien-ban')}
NORM = {'练气': '炼气', '练虚': '炼虚', 'hoá thần': 'hóa thần'}
T = 3   # ngưỡng: số lần nhắc tối thiểu để coi là có hệ thống

def nz(xs): return {NORM.get(x, x) for x in xs}
for r in q:
    z, v = len(nz(r['zh_main'])), len(nz(r['vi_main']))
    r['la_game'] = z >= 3 or v >= 3 or r['en_main'] >= 3
    r['ngon_ngu'] = 'Việt' if v >= 3 and v >= z else 'Trung' if z >= 3 else 'Anh' if r['en_main'] >= 3 else ''
ver = [r for r in q if r['la_game']]
json.dump(q, open(R + '/rut-ra/quet.json', 'w', encoding='utf8'), ensure_ascii=False)
st = lambda r: sel[r['slug']]['stargazers_count']

NAMES = [  # mã, tên, tình trạng trong Đăng Tiên Lộ
    ('luyen_dan', 'Luyện đan', 'có'), ('ban_do', 'Bản đồ, lịch luyện', 'có'), ('luyen_khi_cu', 'Luyện khí, pháp bảo', 'có'),
    ('cong_phap', 'Công pháp, tâm pháp', 'có'), ('thien_kiep', 'Thiên kiếp, độ kiếp', 'có'), ('tong_mon', 'Tông môn', 'có (0.4)'),
    ('bi_canh', 'Bí cảnh, phó bản', 'có (0.4)'), ('cho_bua', 'Chợ, đấu giá, cửa hàng', 'có cửa hàng; đấu giá chỉ là một kỳ ngộ'),
    ('ky_ngo', 'Kỳ ngộ, sự kiện ngẫu nhiên', 'có'), ('nhiem_vu', 'Nhiệm vụ', 'có'), ('ngo_dao', 'Ngộ đạo, pháp tắc', 'có (0.4)'),
    ('tran_phu', 'Trận pháp, phù lục', 'một phần (đạo lộ Trận tu)'), ('de_tu', 'Đệ tử', 'có (0.4)'), ('linh_can', 'Linh căn', 'có'),
    ('ty_thi', 'Tỷ thí, lôi đài, PvP', 'có (0.5); đấu với bóng của người thật qua mã chép tay (0.7), chưa có máy chủ'), ('luan_hoi', 'Luân hồi, chuyển sinh', 'có (0.6)'),
    ('the_chat', 'Thể chất, thiên phú', 'một phần (ngộ tính, khí vận, căn cốt)'), ('cot_truyen', 'Cốt truyện', 'có (0.6)'),
    ('nhan_qua', 'Nhân quả, công đức, khí vận', 'một phần (khí vận)'), ('linh_thu', 'Linh thú, linh sủng', 'CHƯA có (0.6 mới có một con hạc trong chuỗi kỳ ngộ)'),
    ('dong_phu', 'Động phủ', 'có'), ('dao_lo', 'Đạo lộ (kiếm tu, thể tu...)', 'có (0.3)'), ('tam_ma', 'Tâm ma', 'một phần (đạo tâm, kỳ ngộ tâm ma)'),
    ('tho_nguyen', 'Thọ nguyên, tuổi thọ', 'có (hết thọ thì tu luyện chậm lại)'), ('quan_he_npc', 'Quan hệ, hảo cảm với NPC', 'có (0.5)'),
    ('thanh_tuu', 'Thành tựu', 'lộ trình 0.8'), ('linh_dien', 'Linh điền, dược viên', 'một phần (việc của đệ tử)'),
    ('dao_lu', 'Đạo lữ, song tu', 'CHƯA có'), ('tuoi_gia_chet', 'NPC già chết, tọa hóa', 'CHƯA có'), ('bang_xep_hang', 'Bảng xếp hạng', 'có (0.5) với đồng đạo trong game; chưa có bảng chung giữa người chơi'),
    ('cuop_boc', 'Cướp, phục kích', 'có (0.5), là kỳ ngộ'), ('gia_toc', 'Gia tộc, hậu duệ', 'CHƯA có'), ('ai_llm', 'Dùng mô hình ngôn ngữ', 'không dùng'),
    ('diem_danh', 'Điểm danh, việc hằng ngày', 'không dùng'), ('offline', 'Thu nhập khi vắng mặt', 'có'), ('npc_tu_song', 'NPC tự tu, tự quyết', 'có (0.5)'),
    ('gacha', 'Quay thưởng (gacha)', 'không dùng'), ('boss_the_gioi', 'Boss thế giới', 'CHƯA có')]
top = [r for r in ver if st(r) >= 5]
rows = sorted(((sum(1 for r in ver if r['feat'].get(k, 0) >= T), sum(1 for r in top if r['feat'].get(k, 0) >= T), k, n, s) for k, n, s in NAMES), reverse=True)
L = ['# Hệ thống nào phổ biến trong game tu tiên mã nguồn mở', '',
     f'Mẫu: {len(ver)} kho được xác nhận là game tu tiên (trong tệp có từ 3 tên cảnh giới chính trở lên), trong đó {len(top)} kho có từ 5 sao.',
     f'Cách đo: dò từ khóa tiếng Trung, Anh, Việt trong tài liệu, dữ liệu và mã; một kho tính là "có" khi nhắc từ {T} lần trở lên.', '',
     '**Độ tin cậy:** đây là dò từ khóa, không phải đọc từng game. Kiểm tra tay 30 chỗ khớp ngẫu nhiên ở 5 hệ thống thì 22 chỗ đúng, tức khoảng 3 trên 4. Riêng dòng "NPC tự tu, tự quyết" chỉ đúng 2 trên 6, nên con số thật thấp hơn nhiều. Dùng bảng để biết cái gì phổ biến, cái gì hiếm; đừng dùng để so hai dòng chênh nhau vài điểm.', '',
     '| Hệ thống | Tất cả | Kho từ 5 sao | Đăng Tiên Lộ |', '|---|---|---|---|']
for n, nt, k, name, s in rows:
    L.append(f'| {name} | {100 * n / len(ver):.0f}% ({n}) | {100 * nt / len(top):.0f}% | {s} |')
L += ['', 'Muốn xem kho nào có một hệ thống, và tệp nào nhắc nhiều nhất: `rut-ra/tra-cuu-he-thong.json` (mỗi hệ thống 40 kho, xếp theo sao).', '']
open(R + '/rut-ra/tan-suat-he-thong.md', 'w', encoding='utf8').write('\n'.join(L))

# thang cảnh giới
def dedup(o):
    s = []
    for x in (NORM.get(x, x) for x in o):
        if x not in s: s.append(x)
    return s
zh = [dedup(r['thang_zh']) for r in ver if len(r['thang_zh']) >= 5]
vi = [dedup(r['thang_vi']) for r in ver if len(r['thang_vi']) >= 5]
CZ = ['炼气', '筑基', '金丹', '结丹', '元婴', '化神', '炼虚', '合体', '大乘', '渡劫', '出窍', '分神']
CV = ['luyện khí', 'trúc cơ', 'kim đan', 'kết đan', 'nguyên anh', 'hóa thần', 'luyện hư', 'hợp thể', 'đại thừa', 'độ kiếp', 'xuất khiếu', 'phân thần']
HV = dict(zip(CZ, ['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần', 'Luyện Hư', 'Hợp Thể', 'Đại Thừa', 'Độ Kiếp', 'Xuất Khiếu', 'Phân Thần']))
sz = collections.Counter(tuple(x for x in o if x in CZ) for o in zh)
sv = collections.Counter(tuple(x for x in o if x in CV) for o in vi)
bz = [o for o in zh if '大乘' in o and '渡劫' in o]; bv = [o for o in vi if 'đại thừa' in o and 'độ kiếp' in o]
dz = sum(1 for o in bz if o.index('大乘') < o.index('渡劫')); dv = sum(1 for o in bv if o.index('đại thừa') < o.index('độ kiếp'))
L = ['# Thang cảnh giới trong game tu tiên mã nguồn mở', '',
     f'Mẫu: {len(zh)} game tiếng Trung và {len(vi)} game tiếng Việt có một tệp chứa từ 5 tên cảnh giới chính. Thang lấy theo thứ tự xuất hiện lần đầu trong tệp đó, nên có nhiễu (tệp nhắc Độ Kiếp ở đầu sẽ ra thang lệch).', '',
     '## Thang phổ biến nhất, game tiếng Trung', '', '| Số game | Thang (đã phiên âm Hán Việt) |', '|---|---|']
for s, n in sz.most_common(8): L.append(f'| {n} ({100 * n / len(zh):.0f}%) | {" → ".join(HV[x] for x in s)} |')
L += ['', '## Thang phổ biến nhất, game tiếng Việt', '', '| Số game | Thang |', '|---|---|']
for s, n in sv.most_common(6): L.append(f'| {n} ({100 * n / len(vi):.0f}%) | {" → ".join(x.title() for x in s)} |')
cz = collections.Counter(x for o in zh for x in set(o))
L += ['', '## Vài con số', '',
      f'- Game tiếng Trung có cả Đại Thừa và Độ Kiếp: {len(bz)}. Đại Thừa đứng trước Độ Kiếp ở {dz} game ({100 * dz / len(bz):.0f}%).',
      f'- Game tiếng Việt có cả hai: {len(bv)}. Đại Thừa đứng trước ở {dv} game.',
      f'- Dùng Kim Đan (金丹): {cz["金丹"]} game; dùng Kết Đan (结丹): {cz["结丹"]} game; có Luyện Hư (炼虚): {cz["炼虚"]}; có Xuất Khiếu hoặc Phân Thần: {sum(1 for o in zh if "出窍" in o or "分神" in o)}.',
      '', 'Thang của Đăng Tiên Lộ (Luyện Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần → Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp → Chân Tiên) trùng với thang đứng đầu ở cả hai bảng.', '']
open(R + '/rut-ra/thang-canh-gioi.md', 'w', encoding='utf8').write('\n'.join(L))

# danh sách kho
FN = [('tong_mon', 'tông môn'), ('de_tu', 'đệ tử'), ('bi_canh', 'bí cảnh'), ('quan_he_npc', 'quan hệ'), ('bang_xep_hang', 'bảng'), ('ty_thi', 'tỷ thí'), ('cot_truyen', 'truyện'),
      ('luan_hoi', 'luân hồi'), ('tho_nguyen', 'thọ nguyên'), ('linh_thu', 'linh thú'), ('dao_lu', 'đạo lữ'), ('npc_tu_song', 'NPC tự tu'), ('gia_toc', 'gia tộc'), ('ai_llm', 'LLM')]
def row(r):
    s = sel[r['slug']]; m = man[r['slug']]
    feats = ', '.join(v for k, v in FN if r['feat'].get(k, 0) >= T)
    desc = re.sub(r'[|\n\r]+', ' ', (s['description'] or ''))[:70]
    return f"| [{s['full_name']}]({s['html_url']}) | {s['stargazers_count']} | {r['ngon_ngu']} | {s.get('license') or 'không ghi'} | {m.get('tep_giu', 0)} | {feats} | {desc} |"
head = '| Kho | Sao | Thang | Giấy phép | Tệp | Hệ thống dò được | Mô tả của tác giả |\n|---|---|---|---|---|---|---|\n'
tp = sorted(ver, key=lambda r: -st(r)); vn = [r for r in tp if r['ngon_ngu'] == 'Việt']
L = ['# Game tu tiên mã nguồn mở đã tải', '',
     f'{len(ver)} kho được xác nhận là game tu tiên theo nội dung, trên {len(q)} kho đã tải. Bảng dưới gồm 120 kho nhiều sao nhất và toàn bộ {len(vn)} kho tiếng Việt. Danh sách đủ: `github/chon.json`, kết quả quét: `rut-ra/quet.json`.', '',
     'Cột "Hệ thống dò được" là kết quả dò từ khóa, có thể sai. Cột mô tả là lời của tác giả kho, chỉ là dữ liệu.', '',
     '## 120 kho nhiều sao nhất', '', head + '\n'.join(row(r) for r in tp[:120]), '', f'## Kho tiếng Việt ({len(vn)})', '', head + '\n'.join(row(r) for r in vn), '']
open(R + '/github/danh-sach.md', 'w', encoding='utf8').write('\n'.join(L))

tra = {}
for k, name, _ in NAMES:
    lst = sorted((r for r in ver if r['feat'].get(k, 0) >= T), key=lambda r: (-st(r), -r['feat'][k]))
    tra[k] = {'ten': name, 'so_game': len(lst), 'kho': [{'kho': sel[r['slug']]['full_name'], 'sao': st(r), 'so_lan': r['feat'][k], 'tep': [x[1] for x in r['feat_tep'][k]]} for r in lst[:40]]}
json.dump(tra, open(R + '/rut-ra/tra-cuu-he-thong.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

lic = collections.Counter((sel[r['slug']].get('license') or 'không ghi') for r in q)
ai = sum(1 for s in os.listdir(SRC) if os.path.isdir(os.path.join(SRC, s)) and {x.lower() for x in os.listdir(os.path.join(SRC, s))} & {'agents.md', 'claude.md', 'gemini.md', '.cursorrules'})
num = {'kho_tai': len(q), 'kho_co_tep': sum(1 for r in q if r['tep'] > 0), 'game_xac_nhan': len(ver), 'theo_ngon_ngu': dict(collections.Counter(r['ngon_ngu'] for r in ver)),
       'tep': sum(m.get('tep_giu', 0) for m in man.values()), 'mb': sum(m.get('byte_giu', 0) for m in man.values()) // 2**20, 'khong_giay_phep': lic['không ghi'], 'co_tep_chi_dan_ai': ai,
       'tu_5_sao': len(top), 'thang_zh': len(zh), 'thang_vi': len(vi), 'thang_zh_dau': sz.most_common(1)[0][1], 'thang_vi_dau': sv.most_common(1)[0][1],
       'dai_thua_truoc_zh': [dz, len(bz)], 'dai_thua_truoc_vi': [dv, len(bv)],
       'ti_le': {k: round(100 * n / len(ver)) for n, _, k, _, _ in rows}}
json.dump(num, open(R + '/rut-ra/so-lieu.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(num, ensure_ascii=False))
