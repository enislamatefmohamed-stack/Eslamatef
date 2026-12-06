#!/bin/bash
set -e

echo "=== Building the static site (no Flutter) ==="

# Copy the public Firestore content into the repo files the pages read (zero reads per page view).
# If Firestore is unreachable the committed copy stays.
node scripts/snapshot.js || true

rm -rf build/web
mkdir -p build/web

# The pages, images, games and tools are plain files under web/.
cp -r web/. build/web/

# The pages ask for /assets/assets/images/... (course, article and brand images), so the
# repo's assets folder is copied to where those URLs point.
mkdir -p build/web/assets
cp -r assets build/web/assets/

# Small WebP copies of the big card images. scripts/thumbs.js writes build/web/t/...
node scripts/thumbs.js build/web || true

# Visitors who still have the old Flutter service worker installed get this file on their
# next update check: it clears the old caches and unregisters itself.
cp scripts/kill-sw.js build/web/flutter_service_worker.js

echo "=== Static site build complete ==="
