#!/usr/bin/env python3
"""Tải phần chữ (tài liệu, dữ liệu, mã) của các kho đã chọn. Mỗi kho một thư mục riêng. Không chạy mã của kho nào.
Dùng: python3 gh_fetch.py <thư mục kho tham khảo> <hạng: 1|2|all> <số luồng> <giây tối đa cho cả lượt>
Chạy lại được: kho nào đã có biên bản thì bỏ qua."""
import json, os, re, shutil, subprocess, sys, time, tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT, HANG, WORKERS, BUDGET = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
G, SRC = os.path.join(ROOT, 'github'), os.path.join(ROOT, 'ma-nguon')
MAN, TREE = os.path.join(G, 'bien-ban'), os.path.join(G, 'cay')
TMP = tempfile.mkdtemp(prefix='ghfetch-')
for p in (SRC, MAN, TREE): os.makedirs(p, exist_ok=True)

SKIP_DIR = {'node_modules', 'dist', 'build', '.next', '.nuxt', 'vendor', 'library', 'obj', 'bin', 'target', '.godot', 'pods', '.gradle',
            '__pycache__', '.venv', 'venv', 'coverage', 'out', 'release', 'temp', 'logs', 'usersettings', 'thirdparty', 'third_party',
            'bower_components', '.idea', '.vscode', '.github', 'unpackage', '.husky', 'site-packages'}
SKIP_NAME = re.compile(r'(\.min\.(js|css)|\.map|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.lock|cargo\.lock|poetry\.lock|\.meta|\.import|\.d\.ts|\.snap|\.uid|\.bundle\.js|chunk-[\w.]+\.js)$', re.I)
DOC = {'md', 'markdown', 'txt', 'rst', 'adoc', 'org'}
DATA = {'json', 'json5', 'jsonc', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'csv', 'tsv', 'xml', 'tres', 'sql'}
CODE = {'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'vue', 'svelte', 'html', 'htm', 'py', 'lua', 'gd', 'cs', 'java', 'kt', 'go', 'rs', 'rb',
        'php', 'c', 'h', 'cpp', 'hpp', 'cc', 'as', 'dart', 'swift', 'ex', 'erl'}
NOEXT = re.compile(r'^(readme|license|licence|copying|notice|changelog|authors)$', re.I)
ENV = dict(os.environ, GIT_TERMINAL_PROMPT='0', GIT_LITERAL_PATHSPECS='1', GIT_LFS_SKIP_SMUDGE='1', GIT_ASKPASS='true')
GITC = ['git', '-c', 'core.symlinks=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'core.quotepath=false',
        '-c', 'advice.detachedHead=false', '-c', 'protocol.file.allow=never', '-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.required=false']

def run(cmd, timeout):
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=timeout, env=ENV)
        return r.returncode, r.stdout, (r.stderr or b'').decode('utf8', 'replace')[-400:]
    except subprocess.TimeoutExpired:
        return 124, b'', 'quá giờ'

def kind(path):
    parts = path.split('/')
    if any(p.lower() in SKIP_DIR for p in parts[:-1]): return None
    name = parts[-1]
    if SKIP_NAME.search(name): return None
    if '.' not in name: return 'doc' if NOEXT.match(name) else None
    ext = name.rsplit('.', 1)[1].lower()
    return 'doc' if ext in DOC else 'data' if ext in DATA else 'code' if ext in CODE else None

def fetch(rec):
    name = rec['full_name']; slug = name.replace('/', '__')
    mp = os.path.join(MAN, slug + '.json')
    d = os.path.join(SRC, slug)
    if os.path.exists(mp) and os.path.isdir(d): return 'bỏ qua'
    shutil.rmtree(d, ignore_errors=True)
    man = {'full_name': name, 'hang': rec['hang'], 'sao': rec['stargazers_count'], 'giay_phep_github': rec.get('license'), 't': time.strftime('%Y-%m-%d %H:%M')}
    cap = 4000 if rec['hang'] == 1 else 1500
    code, _, err = run(GITC + ['clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', '--single-branch', 'https://github.com/' + name, d], 200)
    if code:
        man['loi'] = 'clone: ' + err.strip()[-200:]; shutil.rmtree(d, ignore_errors=True)
    else:
        _, sha, _ = run(GITC + ['-C', d, 'rev-parse', 'HEAD'], 30); man['sha'] = sha.decode().strip()
        code, out, err = run(GITC + ['-C', d, 'ls-tree', '-r', '-z', 'HEAD'], 120)
        ents = []
        for e in out.split(b'\0'):
            if not e or b'\t' not in e: continue
            meta, path = e.split(b'\t', 1); mm = meta.split()
            ents.append((mm[0].decode(), path.decode('utf8', 'replace'), mm[2].decode()))
        man['tep_tong'] = len(ents)
        with open(os.path.join(TREE, slug + '.txt'), 'w', encoding='utf8') as f:
            f.write('\n'.join(p for _, p, _ in ents[:30000]) + '\n')
        cand = []
        for mode, p, oid in ents:
            if mode not in ('100644', '100755') or '�' in p or '\n' in p: continue
            k = kind(p)
            if k: cand.append((('doc', 'data', 'code').index(k), p.count('/'), p, oid))
        cand.sort(); sel = [c[2] for c in cand[:cap]]; oids = sorted({c[3] for c in cand[:cap]})
        man['tep_chon'] = len(sel); man['bi_cat'] = len(cand) > cap
        if sel:
            lst = os.path.join(TMP, slug + '.lst')
            with open(lst, 'wb') as f: f.write(b'\0'.join(p.encode('utf8') for p in sel))
            ol = os.path.join(TMP, slug + '.oid')
            with open(ol, 'w') as f: f.write('\n'.join(oids) + '\n')
            # tải mọi tệp cần trong MỘT yêu cầu, nếu không git sẽ tải lẻ từng tệp rất chậm
            try:
                with open(ol, 'rb') as fin:
                    r = subprocess.run(GITC + ['-C', d, '-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '-q', 'origin', '--no-tags', '--no-write-fetch-head',
                                               '--recurse-submodules=no', '--filter=blob:none', '--stdin'], stdin=fin, capture_output=True, timeout=300, env=ENV)
                if r.returncode: man['canh_bao'] = 'fetch: ' + (r.stderr or b'').decode('utf8', 'replace').strip()[-160:]
            except subprocess.TimeoutExpired:
                man['canh_bao'] = 'fetch: quá giờ'
            os.remove(ol)
            code, _, err = run(GITC + ['-C', d, 'checkout', '-q', 'HEAD', '--pathspec-from-file=' + lst, '--pathspec-file-nul'], 300 if not man.get('canh_bao') else 60)
            os.remove(lst)
            if code: man['loi'] = 'checkout: ' + err.strip()[-200:]
        n = b = big = 0
        for dp, dn, fn in os.walk(d):
            if '.git' in dn: dn.remove('.git')
            for x in fn:
                fp = os.path.join(dp, x)
                try:
                    if os.path.islink(fp): os.remove(fp); continue
                    s = os.path.getsize(fp)
                    if s > 1_500_000: os.remove(fp); big += 1; continue
                    n += 1; b += s
                except OSError: pass
        man['tep_giu'] = n; man['byte_giu'] = b; man['bo_vi_lon'] = big
        shutil.rmtree(os.path.join(d, '.git'), ignore_errors=True)   # đã ghi sha; bỏ .git cho nhẹ
        lic = [x for x in os.listdir(d) if re.match(r'(licen[sc]e|copying)', x, re.I)] if os.path.isdir(d) else []
        man['tep_giay_phep'] = lic[:3]
    json.dump(man, open(mp, 'w', encoding='utf8'), ensure_ascii=False)
    return 'lỗi' if man.get('loi') else 'xong'

sel = json.load(open(os.path.join(G, 'chon.json'), encoding='utf8'))
if HANG != 'all': sel = [r for r in sel if str(r['hang']) == HANG]
done = lambda r: os.path.exists(os.path.join(MAN, r['full_name'].replace('/', '__') + '.json')) and os.path.isdir(os.path.join(SRC, r['full_name'].replace('/', '__')))
todo = [r for r in sel if not done(r)]
print(f'cần tải {len(todo)}/{len(sel)}', flush=True)
t0, stat = time.time(), {}
with ThreadPoolExecutor(WORKERS) as ex:
    futs = {}
    it = iter(todo)
    def feed():
        while len(futs) < WORKERS * 2 and time.time() - t0 < BUDGET:
            r = next(it, None)
            if r is None: return
            futs[ex.submit(fetch, r)] = r['full_name']
    feed()
    while futs:
        for f in as_completed(list(futs)):
            nm = futs.pop(f)
            try: s = f.result()
            except Exception as e: s = 'lỗi'; print('NGOẠI LỆ', nm, repr(e)[:150], flush=True)
            stat[s] = stat.get(s, 0) + 1
            break
        feed()
shutil.rmtree(TMP, ignore_errors=True)
left = len([r for r in sel if not done(r)])
print(f'lượt này: {stat} trong {time.time() - t0:.0f} giây | còn lại {left}', flush=True)
