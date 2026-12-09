#!/usr/bin/env python3
"""Lists YouTube course lectures (channel RSS) that are not yet lessons on the site. Exit 0 always; prints MISSING lines.
Run at 18:00 Cairo on each lecture day, then author the page and run scripts/publish-lesson.py."""
import json, re, urllib.request
CH = 'UC1KHaqav6tD6wLDgF1lucSA'; KEY = 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U'
g = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read().decode()
rss = g(f'https://www.youtube.com/feeds/videos.xml?channel_id={CH}')
c = json.loads(g(f'https://firestore.googleapis.com/v1/projects/eslam-atef-code-ai/databases/(default)/documents/courses/01_cs_fundamentals?key={KEY}'))
have = set(re.findall(r'youtu\.be/([\w-]{11})', json.dumps(c)))
for e in re.findall(r'<entry>.*?</entry>', rss, re.S):
    vid = re.search(r'<yt:videoId>(.*?)<', e).group(1); t = re.search(r'<title>(.*?)</title>', e).group(1)
    m = re.search(r'المحاضرة\s*(\d+)', t)
    if m and 'كورس البرمجة والذكاء الاصطناعي للأطفال' in t and vid not in have:
        d = re.search(r'<media:description>(.*?)</media:description>', e, re.S)
        print('MISSING', int(m.group(1)), vid, t, '\n', (d.group(1) if d else '')[:1500])
