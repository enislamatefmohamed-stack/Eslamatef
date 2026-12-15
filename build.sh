#!/bin/bash
set -e

echo "=== Building the static site (no Flutter) ==="

# Copy the public Firestore content into the repo files the pages read (zero reads per page view).
# If Firestore is unreachable the committed copy stays.
node scripts/snapshot.js || true
# The snapshot comes from Firestore with the old .png paths; point it at the WebP files.
node scripts/webp-refs.js || true

rm -rf build/web
mkdir -p build/web

# The pages, images, games and tools are plain files under web/.
cp -r web/. build/web/

# The pages ask for /assets/assets/images/... (course, article and brand images), so the
# repo's assets folder is copied to where those URLs point.
mkdir -p build/web/assets
cp -r assets build/web/assets/

# The exam players and their question banks are committed under web/exams/files/ (the academy Drive
# folder they came from was deleted). Drive is asked only for a file the repo does not have, and a
# download that fails or does not parse stops the build — an error page must never be published as
# an exam.
mkdir -p build/web/exams/files
node -e '
const ex = require("./server/exams");
const skip = ex.NO_FILES || new Set();
for (const e of ex.EXAMS) {
  if (skip.has(e.file)) continue;
  if (e.drive && e.drive.html) console.log(e.drive.html + " " + e.file + ".html");
  if (e.drive && e.drive.json) console.log(e.drive.json + " " + e.file + ".json");
}' | while read -r id name; do
  target="build/web/exams/files/$name"
  if [ -s "$target" ]; then continue; fi
  tmp="$(mktemp)"
  if ! curl -fsSL --max-time 90 "https://drive.usercontent.google.com/download?id=$id&export=download" -o "$tmp"; then
    rm -f "$tmp"; echo "ERROR: could not download $name from Drive"; exit 1
  fi
  case "$name" in
    *.json) node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$tmp" || { rm -f "$tmp"; echo "ERROR: $name is not valid JSON"; exit 1; } ;;
    *.html) grep -qi '<html' "$tmp" || { rm -f "$tmp"; echo "ERROR: $name is not an HTML page"; exit 1; } ;;
  esac
  mv "$tmp" "$target"
done
echo "exams copied: $(ls build/web/exams/files | wc -l)"

# Nothing ships with an exam file missing or broken.
node -e '
const fs = require("fs");
const ex = require("./server/exams");
const skip = ex.NO_FILES || new Set();
const need = ex.EXAMS.filter((e) => !skip.has(e.file));
const missing = [], broken = [];
for (const e of need) {
  for (const k of ["html", "json"]) {
    const p = "build/web/exams/files/" + e.file + "." + k;
    if (!fs.existsSync(p) || fs.statSync(p).size < 2000) { missing.push(p); continue; }
    const t = fs.readFileSync(p, "utf8");
    if (k === "json") {
      try { if (!(JSON.parse(t).questions || []).length) broken.push(p); } catch (_) { broken.push(p); }
    } else if (!/<html/i.test(t.slice(0, 2000))) { broken.push(p); }
  }
}
if (missing.length || broken.length) {
  console.error("exam files missing:", missing, "broken:", broken);
  process.exit(1);
}
console.log("exam files checked:", need.length * 2);
'

# Small WebP copies of the big card images. scripts/thumbs.js writes build/web/t/...
node scripts/thumbs.js build/web || true

# Visitors who still have the old Flutter service worker installed get this file on their
# next update check: it clears the old caches and unregisters itself.
cp scripts/kill-sw.js build/web/flutter_service_worker.js

# Nothing is published unless every page and every exam file really renders.
# scripts/verify-build.js checks the exam files and renders every page (home, articles,
# courses, exams, tools, /read) with the same handlers the site uses, so a page that
# would come out empty, tiny or as an error page stops the build here. Vercel then keeps
# the previous deployment live instead of publishing a broken one.
node scripts/verify-build.js

# Which commit this deployment is. The live check after the deploy
# (.github/workflows/site-health.yml) waits for this before it starts, so it never
# checks the previous deployment by mistake.
node -e 'require("fs").writeFileSync("build/web/deploy-info.json", JSON.stringify({ sha: process.env.VERCEL_GIT_COMMIT_SHA || "local", at: new Date().toISOString() }))'

echo "=== Static site build complete ==="
