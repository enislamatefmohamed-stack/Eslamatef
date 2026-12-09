# Adding a course lecture to the site (same time as YouTube)
1. `python3 scripts/check-new-lecture.py` lists lectures on YouTube not yet on the site (number, video id, title, description).
2. Author the lesson page as one HTML file in the same format as lecture 07 (copy its `htmlCode` from Firestore as the template).
3. `python3 scripts/publish-lesson.py --number N --video-id ID --title "TITLE" --html-file page.html`
   Writes courses/01_cs_fundamentals.lessons in Firestore (admin refresh token from the vault, read back and verified), then runs scripts/snapshot.js and pushes the refreshed snapshot to main; Vercel redeploys by itself.
Secrets: `tools vault write-file` for "Firebase refresh token — Code AI admin (وكيل المقالات)" and "GitHub token — Eslamatef contents (وكيل المقالات)", then set FIREBASE_REFRESH_TOKEN_FILE and GITHUB_TOKEN_FILE.
Self test: `--roundtrip --number 7` rewrites lecture 07 unchanged.
