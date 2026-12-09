#!/usr/bin/env python3
"""Publish (or replace) one course lesson in Firestore, then refresh the site snapshot.
Usage:
  python3 scripts/publish-lesson.py --number 8 --video-id XXXXXXXXXXX --title "..." --html-file lesson.html [--duration 00:45:00] [--course 01_cs_fundamentals] [--no-push]
  python3 scripts/publish-lesson.py --roundtrip --number 7        # rewrite an existing lesson unchanged (self test)
Env: FIREBASE_REFRESH_TOKEN_FILE, GITHUB_TOKEN_FILE (paths to files holding the secrets).
Auth: Firebase refresh token of the site admin -> ID token -> Firestore REST PATCH of courses/<id>.lessons
(guarded by updateTime, so a concurrent edit makes it fail instead of overwriting).
"""
import argparse, json, os, subprocess, sys, time, urllib.request, urllib.parse, urllib.error
PROJECT = 'eslam-atef-code-ai'; KEY = 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U'
DOC = f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents'

def http(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'HTTP {e.code} {url.split("?")[0]}: {e.read().decode()[:400]}')

def id_token():
    rt = open(os.environ['FIREBASE_REFRESH_TOKEN_FILE']).read().strip()
    j = http(f'https://securetoken.googleapis.com/v1/token?key={KEY}',
             urllib.parse.urlencode({'grant_type': 'refresh_token', 'refresh_token': rt}).encode(),
             {'Content-Type': 'application/x-www-form-urlencoded'})
    return j['id_token']

def enc(v):
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if v is None: return {'nullValue': None}
    if isinstance(v, str): return {'stringValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [enc(x) for x in v]}}
    if isinstance(v, dict): return {'mapValue': {'fields': {k: enc(x) for k, x in v.items()}}}
    raise TypeError(type(v))

def dec(f):
    k = next(iter(f))
    v = f[k]
    if k == 'integerValue': return int(v)
    if k == 'nullValue': return None
    if k == 'arrayValue': return [dec(x) for x in v.get('values', [])]
    if k == 'mapValue': return {a: dec(b) for a, b in v.get('fields', {}).items()}
    return v

def main():
    a = argparse.ArgumentParser()
    a.add_argument('--course', default='01_cs_fundamentals'); a.add_argument('--number', type=int, required=True)
    a.add_argument('--video-id'); a.add_argument('--title'); a.add_argument('--html-file'); a.add_argument('--duration', default='')
    a.add_argument('--roundtrip', action='store_true'); a.add_argument('--no-push', action='store_true'); a.add_argument('--dry-run', action='store_true')
    o = a.parse_args()
    tok = id_token(); H = {'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}
    cur = http(f'{DOC}/courses/{o.course}', headers=H)
    upd = cur['updateTime']
    lessons = dec(cur['fields']['lessons'])
    idx = next((i for i, l in enumerate(lessons) if l.get('number') == o.number), None)
    if o.roundtrip:
        assert idx is not None; new = lessons[idx]
    else:
        html = open(o.html_file, encoding='utf-8').read()
        assert len(html) > 5000 and '<body' in html, 'lesson html looks wrong'
        url = f'https://youtu.be/{o.video_id}'
        base = lessons[idx] if idx is not None else {}
        lid = base.get('id') or f'lec_{int(time.time()*1000)}'
        new = {'editorType': 'html', 'bookLink': '', 'bookUrl': '', 'duration': o.duration or base.get('duration', ''),
               'title': o.title, 'courseId': o.course, 'number': o.number, 'id': lid, 'videoUrl': url, 'youtubeUrl': url,
               'isPublished': True, 'content': html, 'htmlCode': html, 'hasQuiz': True, 'quizHtml': html}
    out = list(lessons)
    if idx is None: out.append(new)
    else: out[idx] = new
    out.sort(key=lambda l: l.get('number') or 0)
    print('lessons before:', len(lessons), 'after:', len(out), 'target id:', new['id'])
    if o.dry_run: return
    body = json.dumps({'fields': {'lessons': enc(out)}}).encode()
    q = f'?updateMask.fieldPaths=lessons&currentDocument.updateTime={urllib.parse.quote(upd)}'
    http(f'{DOC}/courses/{o.course}{q}', body, H, 'PATCH')
    chk = dec(http(f'{DOC}/courses/{o.course}', headers=H)['fields']['lessons'])
    assert chk == out, 'readback differs from what was written'
    print('firestore write verified')
    if not o.no_push: push_snapshot()

def push_snapshot():
    tk = open(os.environ['GITHUB_TOKEN_FILE']).read().strip()
    d = '/tmp/snap-push'; subprocess.run(['rm', '-rf', d])
    url = f'https://x-access-token:{tk}@github.com/enislamatefmohamed-stack/Eslamatef.git'
    run = lambda *c: subprocess.run(c, cwd=d, check=True)
    subprocess.run(['git', 'clone', '-q', '--depth', '1', url, d], check=True)
    run('node', 'scripts/snapshot.js')
    st = subprocess.run(['git', 'status', '--porcelain'], cwd=d, capture_output=True, text=True).stdout
    if not st.strip(): print('snapshot unchanged'); return
    run('git', 'add', 'server/data', 'web/notifications.json')
    run('git', '-c', 'user.name=Code AI site agent', '-c', 'user.email=agent@codeai.local', 'commit', '-q', '-m', 'content: refresh snapshot (lesson published)')
    run('git', 'push', '-q', 'origin', 'HEAD:main'); print('snapshot pushed')

if __name__ == '__main__': main()
