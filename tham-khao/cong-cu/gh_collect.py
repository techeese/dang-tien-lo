#!/usr/bin/env python3
"""Gom danh sách kho GitHub về game tu tiên: chạy nhiều truy vấn tìm kiếm, gộp, bỏ trùng, lưu siêu dữ liệu.
Dùng: python3 gh_collect.py <thư mục ra>
Chỉ gọi `gh api` (REST). Không tải mã, không chạy mã của ai."""
import json, subprocess, sys, time, os

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

# (truy vấn, số trang 100 kết quả, sắp xếp)
QUERIES = [
    ('修仙', 5, 'stars'), ('修仙', 3, 'updated'), ('xiuxian', 4, 'stars'), ('修真', 3, 'stars'),
    ('文字修仙', 2, 'stars'), ('修仙模拟器', 2, 'stars'), ('修仙游戏', 2, 'stars'), ('修仙 游戏', 2, 'stars'),
    ('放置修仙', 1, 'stars'), ('挂机修仙', 1, 'stars'), ('修仙 放置', 1, 'stars'), ('修仙 mud', 1, 'stars'),
    ('修仙 文字游戏', 1, 'stars'), ('凡人修仙', 1, 'stars'), ('仙侠 游戏', 1, 'stars'), ('仙侠', 2, 'stars'),
    ('xianxia', 2, 'stars'), ('xianxia game', 2, 'stars'), ('cultivation xianxia', 1, 'stars'),
    ('cultivation idle game', 1, 'stars'), ('cultivation game immortal', 1, 'stars'), ('immortal cultivation', 1, 'stars'),
    ('cultivation simulator', 1, 'stars'), ('wuxia game', 2, 'stars'), ('武侠 游戏', 2, 'stars'), ('武侠 mud', 1, 'stars'),
    ('tu tiên', 2, 'stars'), ('tu tien', 2, 'stars'), ('tu tien game', 2, 'stars'), ('tiên hiệp', 1, 'stars'),
    ('topic:xiuxian', 2, 'stars'), ('topic:xianxia', 1, 'stars'), ('topic:cultivation', 1, 'stars'),
    ('topic:wuxia', 1, 'stars'), ('topic:修仙', 1, 'stars'), ('渡劫 游戏', 1, 'stars'), ('宗门 游戏', 1, 'stars'),
    ('修仙 idle', 1, 'stars'), ('修仙 rpg', 1, 'stars'), ('修仙 html5', 1, 'stars'), ('修仙 vue', 1, 'stars'),
    ('修仙 小程序', 1, 'stars'), ('修仙 unity', 1, 'stars'), ('修仙 godot', 1, 'stars'), ('修仙 cocos', 1, 'stars'),
]
KEEP = ['full_name', 'html_url', 'description', 'stargazers_count', 'forks_count', 'language', 'size', 'pushed_at',
        'created_at', 'topics', 'archived', 'fork', 'default_branch', 'homepage']

seen, log = {}, []
for q, pages, sort in QUERIES:
    got = 0
    for p in range(1, pages + 1):
        cmd = ['gh', 'api', '-X', 'GET', 'search/repositories', '-f', f'q={q}', '-f', f'sort={sort}', '-f', 'order=desc',
               '-f', 'per_page=100', '-f', f'page={p}']
        for attempt in range(3):
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
            if r.returncode == 0:
                break
            time.sleep(20 if 'rate limit' in (r.stderr + r.stdout).lower() else 5)
        if r.returncode != 0:
            log.append(f'LỖI {q!r} trang {p}: {(r.stderr or r.stdout)[:160]}')
            break
        try:
            d = json.loads(r.stdout)
        except Exception as e:
            log.append(f'LỖI đọc JSON {q!r} trang {p}: {e}')
            break
        items = d.get('items', [])
        for it in items:
            k = it['full_name']
            rec = seen.get(k)
            if not rec:
                rec = {f: it.get(f) for f in KEEP}
                rec['license'] = (it.get('license') or {}).get('spdx_id')
                rec['queries'] = []
                seen[k] = rec
            if q not in rec['queries']:
                rec['queries'].append(q)
        got += len(items)
        if p == 1:
            total = d.get('total_count')
        if len(items) < 100:
            break
        time.sleep(2.2)
    log.append(f'{q!r} ({sort}): tổng {total}, lấy {got}')
    time.sleep(2.2)

json.dump(list(seen.values()), open(os.path.join(OUT, 'ung-vien.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
open(os.path.join(OUT, 'nhat-ky-tim.txt'), 'w', encoding='utf8').write('\n'.join(log) + '\n')
print('\n'.join(log))
print('TỔNG KHO KHÁC NHAU:', len(seen))
