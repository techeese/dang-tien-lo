#!/usr/bin/env python3
"""Mở tay vài chỗ khớp của một ý để xem từ khóa bắt đúng hay sai.
Chạy: python3 -I soi_y.py <thư mục kho tham khảo> <tệp kết quả của dem_y.py> <mã ý,mã ý...> [số kho mỗi ý] [hạt giống]"""
import json, random, subprocess, sys
R, F, codes = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
N = int(sys.argv[4]) if len(sys.argv) > 4 else 6
random.seed(int(sys.argv[5]) if len(sys.argv) > 5 else 7)
d = json.load(open(F, encoding='utf8'))
ver = {r['slug'] for r in json.load(open(R + '/rut-ra/quet.json', encoding='utf8')) if r.get('la_game')}
for y in d['y']:
    if y['ma'] not in codes: continue
    p = subprocess.run(['rg', '-i', '-c', '--no-messages', '--no-ignore', '--hidden', '-e', y['mau'], '.'], cwd=R + '/ma-nguon', capture_output=True, text=True, errors='replace')
    per = {}
    for line in p.stdout.splitlines():
        path, _, n = line.rpartition(':')
        if n.isdigit():
            slug = path.lstrip('./').split('/', 1)[0]; per.setdefault(slug, []).append((int(n), path))
    have = [s for s in per if s in ver and sum(n for n, _ in per[s]) >= d['nguong']]
    print('\n=====', y['ten'], len(have))
    for s in (have if len(have) <= N else random.sample(have, N)):
        n, path = max(per[s])
        r = subprocess.run(['rg', '-i', '-m', '2', '-o', '--no-messages', '-e', '.{0,44}(' + y['mau'] + ').{0,44}', path], cwd=R + '/ma-nguon', capture_output=True, text=True, errors='replace')
        print(' -', s[:36], '|', sum(n for n, _ in per[s]), '|', path.split('/', 2)[-1][:44], '|', ' // '.join(x.strip()[:120] for x in r.stdout.splitlines()[:2]))
