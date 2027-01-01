#!/usr/bin/env python3
"""Lists YouTube course lectures (channel RSS) that are not yet lessons on the site. Exit 0 always; prints MISSING lines.
Run at 18:00 Cairo on each lecture day, then author the page and run scripts/publish-lesson.py.
Covers every open course: 01_cs_fundamentals and 06_ai_agents."""
import json, re, urllib.request, urllib.error
CH = 'UC1KHaqav6tD6wLDgF1lucSA'; KEY = 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U'
COURSES = ['01_cs_fundamentals', '06_ai_agents']
g = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read().decode()

def course_json(cid):
    try:
        return json.loads(g(f'https://firestore.googleapis.com/v1/projects/eslam-atef-code-ai/databases/(default)/documents/courses/{cid}?key={KEY}'))
    except urllib.error.HTTPError as e:
        print(f'NOTE course {cid}: HTTP {e.code} (no document yet)')
        return {}

have = set()
for cid in COURSES:
    have |= set(re.findall(r'youtu\.be/([\w-]{11})', json.dumps(course_json(cid))))

def which_course(title):
    if 'البرمجة والذكاء الاصطناعي للأطفال' in title:
        return '01_cs_fundamentals'
    if 'ذكاء اصطناعي' in title or 'الذكاء الاصطناعي' in title:
        return '06_ai_agents'
    return '?'

rss = g(f'https://www.youtube.com/feeds/videos.xml?channel_id={CH}')
for e in re.findall(r'<entry>.*?</entry>', rss, re.S):
    vid = re.search(r'<yt:videoId>(.*?)<', e).group(1); t = re.search(r'<title>(.*?)</title>', e).group(1)
    m = re.search(r'(?:المحاضرة|الدرس)\s*(\d+)', t)
    cid = which_course(t)
    if m and cid != '?' and vid not in have:
        d = re.search(r'<media:description>(.*?)</media:description>', e, re.S)
        print('MISSING', cid, int(m.group(1)), vid, t, '\n', (d.group(1) if d else '')[:1500])
