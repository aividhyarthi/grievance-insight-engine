#!/usr/bin/env bash
# deploy-all.sh — run this from inside the thesecondspring repo directory
# Usage: bash deploy-all.sh
#
# Downloads the staging repo as ONE tarball (not 90 separate curl calls, which
# hit GitHub rate limits and saved "400: Invalid request" into the blog files).

set -e

BRANCH="claude/perimenopause-chat-app-kgml4"
REPO="aividhyarthi/grievance-insight-engine"
WORK="$(mktemp -d)"

echo "=== Deploying The Second Spring updates ==="
echo "→ Downloading staging repo (single tarball)..."
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" -o "$WORK/repo.tar.gz"

echo "→ Extracting..."
tar xzf "$WORK/repo.tar.gz" -C "$WORK"
SRC="$WORK/$(tar tzf "$WORK/repo.tar.gz" | head -1)tmp"

# Sanity check — make sure the blog files are real markdown, not error pages
if ! head -1 "$SRC/blog/blood-clots-periods-perimenopause.md" | grep -q "^---"; then
  echo "ERROR: downloaded blog files look corrupt. Aborting."
  exit 1
fi

# 1. Layout — Journal nav dropdown
echo "→ Layout..."
cp "$SRC/ss-layout.astro" "src/layouts/Layout.astro"

# 1b. AdSense ads.txt (served at site root via public/)
echo "→ ads.txt..."
mkdir -p public
cp "$SRC/ss-ads.txt" "public/ads.txt"

# 1c. robots.txt (allows all crawlers, points to sitemap + news sitemap)
echo "→ robots.txt..."
cp "$SRC/ss-robots.txt" "public/robots.txt"

# 2. Symptoms page
echo "→ Symptoms page..."
cp "$SRC/ss-symptoms-cards.astro" "src/pages/symptoms.astro"

# 2b. Interactive body-map check page
echo "→ Interactive check page..."
cp "$SRC/ss-check.astro" "src/pages/check.astro"

# 2c. Symptom quiz page
echo "→ Quiz page..."
cp "$SRC/ss-quiz.astro" "src/pages/quiz.astro"

# 2d. Favicon
echo "→ Favicon..."
cp "$SRC/ss-favicon.svg" "public/favicon.svg"

# 2e. Rebrand fix — pages with page-specific hardcoded colors
echo "→ Rebranded pages..."
mkdir -p src/pages/guide src/pages/community
mkdir -p src/pages/spring src/pages/wind src/pages/longevity
cp "$SRC/ss-root.astro"                        "src/pages/index.astro"
cp "$SRC/ss-spring-index.astro"                "src/pages/spring/index.astro"
cp "$SRC/ss-layout-wind.astro"                 "src/layouts/LayoutWind.astro"
cp "$SRC/ss-wind-index.astro"                  "src/pages/wind/index.astro"
cp "$SRC/ss-wind-quiz.astro"                    "src/pages/wind/quiz.astro"
cp "$SRC/ss-favicon-wind.svg"                  "public/favicon-wind.svg"
cp "$SRC/ss-layout-longevity.astro"            "src/layouts/LayoutLongevity.astro"
cp "$SRC/ss-longevity-index.astro"             "src/pages/longevity/index.astro"
cp "$SRC/ss-favicon-longevity.svg"             "public/favicon-longevity.svg"

# 2e-2. Second Wind + Longevity guide sections
echo "→ Second Wind + Longevity guide pages..."
mkdir -p src/pages/wind/guide src/pages/longevity/guide
cp "$SRC/ss-wind-how-it-works.astro"           "src/pages/wind/how-it-works.astro"
cp "$SRC/ss-wind-guide-index.astro"            "src/pages/wind/guide/index.astro"
cp "$SRC/ss-wind-guide-symptoms.astro"         "src/pages/wind/guide/symptoms.astro"
cp "$SRC/ss-wind-guide-energy.astro"           "src/pages/wind/guide/energy.astro"
cp "$SRC/ss-wind-guide-muscle.astro"           "src/pages/wind/guide/muscle.astro"
cp "$SRC/ss-wind-guide-mood.astro"             "src/pages/wind/guide/mood.astro"
cp "$SRC/ss-wind-guide-sleep.astro"            "src/pages/wind/guide/sleep.astro"
cp "$SRC/ss-wind-guide-sexual-health.astro"    "src/pages/wind/guide/sexual-health.astro"
cp "$SRC/ss-wind-guide-talk-to-doctor.astro"   "src/pages/wind/guide/talk-to-doctor.astro"
cp "$SRC/ss-longevity-guide-index.astro"       "src/pages/longevity/guide/index.astro"
cp "$SRC/ss-longevity-guide-food.astro"        "src/pages/longevity/guide/food.astro"
cp "$SRC/ss-longevity-guide-movement.astro"    "src/pages/longevity/guide/movement.astro"
cp "$SRC/ss-longevity-guide-sleep-rhythm.astro" "src/pages/longevity/guide/sleep-rhythm.astro"
cp "$SRC/ss-longevity-guide-mind-stress.astro" "src/pages/longevity/guide/mind-stress.astro"
cp "$SRC/ss-longevity-guide-ayurveda.astro"    "src/pages/longevity/guide/ayurveda.astro"

# 2e-3. Second Wind + Longevity journals
echo "→ Second Wind + Longevity journals..."
mkdir -p src/pages/wind/blog src/pages/longevity/blog
cp "$SRC/ss-content-config.ts"                 "src/content/config.ts"
cp "$SRC/ss-blog-related.ts"                   "src/lib/blog-related.ts"
cp "$SRC/ss-interlink-topics.ts"                "src/lib/interlink-topics.ts"
cp "$SRC/ss-wind-blog-index.astro"             "src/pages/wind/blog/index.astro"
cp "$SRC/ss-wind-blog-slug.astro"              "src/pages/wind/blog/[slug].astro"
cp "$SRC/ss-longevity-blog-index.astro"        "src/pages/longevity/blog/index.astro"
cp "$SRC/ss-longevity-blog-slug.astro"         "src/pages/longevity/blog/[slug].astro"
mkdir -p src/content/wind-blog src/content/longevity-blog

cp "$SRC/ss-page-menopause.astro"              "src/pages/menopause.astro"
cp "$SRC/ss-page-guide-sexual-wellness.astro"  "src/pages/guide/sexual-wellness.astro"
cp "$SRC/ss-page-guide-hair-skin.astro"        "src/pages/guide/hair-skin.astro"
cp "$SRC/ss-page-guide-mood-memory.astro"      "src/pages/guide/mood-memory.astro"
cp "$SRC/ss-page-guide-sleep.astro"            "src/pages/guide/sleep.astro"
cp "$SRC/ss-page-guide-weight.astro"           "src/pages/guide/weight.astro"
cp "$SRC/ss-page-guide-symptoms.astro"         "src/pages/guide/symptoms.astro"
cp "$SRC/ss-page-guide-talk-to-doctor.astro"   "src/pages/guide/talk-to-doctor.astro"
cp "$SRC/ss-page-myths.astro"                  "src/pages/myths.astro"
cp "$SRC/ss-page-community-index.astro"        "src/pages/community/index.astro"
cp "$SRC/ss-page-privacy.astro"                "src/pages/privacy.astro"
cp "$SRC/ss-page-terms.astro"                  "src/pages/terms.astro"
cp "$SRC/ss-page-for-employers.astro"          "src/pages/for-employers.astro"
cp "$SRC/ss-page-how-it-works.astro"           "src/pages/how-it-works.astro"
mkdir -p src/pages/blog
cp "$SRC/ss-page-blog-index.astro"             "src/pages/blog/index.astro"
cp "$SRC/ss-sitemap.ts"                        "src/pages/sitemap.xml.ts"
cp "$SRC/ss-news-sitemap.ts"                    "src/pages/news-sitemap.xml.ts"

# 2g. AI-engine surfaces: shared schema helpers, llms.txt, llms-full.txt, per-article
# .md twins, sitemap index, RSS, and author profile pages.
echo "→ AI/AEO surfaces (schema, llms.txt, .md twins, sitemap index, RSS, authors)..."
mkdir -p src/lib src/pages/authors
cp "$SRC/ss-schema.ts"                         "src/lib/schema.ts"
cp "$SRC/ss-ai-content.ts"                     "src/lib/ai-content.ts"
cp "$SRC/ss-llms.txt.ts"                       "src/pages/llms.txt.ts"
cp "$SRC/ss-llms-full.txt.ts"                  "src/pages/llms-full.txt.ts"
cp "$SRC/ss-rss.xml.ts"                        "src/pages/rss.xml.ts"
cp "$SRC/ss-sitemap-index.xml.ts"              "src/pages/sitemap-index.xml.ts"
cp "$SRC/ss-authors-index.astro"               "src/pages/authors/index.astro"
cp "$SRC/ss-authors-slug.astro"                "src/pages/authors/[slug].astro"
cp "$SRC/ss-md-blog.ts"                        "src/pages/blog/[slug].md.ts"
mkdir -p src/pages/wind/blog src/pages/longevity/blog
cp "$SRC/ss-md-wind-blog.ts"                   "src/pages/wind/blog/[slug].md.ts"
cp "$SRC/ss-md-longevity-blog.ts"              "src/pages/longevity/blog/[slug].md.ts"

# 2f. Chat removed for now (costs API credits per message, unpredictable
# under paid marketing traffic). Source kept in staging as ss-chat.astro /
# ss-chat-api.ts in case it comes back later.
echo "→ Removing chat page + API..."
rm -f src/pages/chat.astro src/pages/api/chat.ts

# 3. Voices — remove old flat file to avoid routing conflict, then create subdirectory pages
echo "→ Voices pages..."
rm -f src/pages/voices.astro
mkdir -p src/pages/voices
cp "$SRC/ss-voices-index.astro" "src/pages/voices/index.astro"
cp "$SRC/ss-voices-slug.astro"  "src/pages/voices/[slug].astro"

# 3b. Blog post template (rebrand fix — was never wired into this script before)
echo "→ Blog post template..."
cp "$SRC/ss-blog-slug.astro" "src/pages/blog/[slug].astro"

# 4. Blog categories — updated with new sections
echo "→ Blog categories..."
cp "$SRC/ss-blog-categories.ts" "src/lib/blog-categories.ts"

# 5. Blog posts — staggered by pubDate, same gating as the automated
# sync-content.yml workflow, so a manual deploy doesn't dump every
# future-dated post live all at once either.
echo "→ Blog posts (staggered by pubDate)..."
mkdir -p src/content/blog
now_epoch=$(date -u +%s)
copy_due() {
  local src_dir="$1" dest_dir="$2" f pubdate pub_epoch
  mkdir -p "$dest_dir"
  for f in "$src_dir"/*.md; do
    [ -e "$f" ] || continue
    pubdate=$(grep -m1 '^pubDate:' "$f" 2>/dev/null | sed -E 's/^pubDate:[[:space:]]*//; s/^"//; s/"$//') || true
    pub_epoch=$(date -u -d "$pubdate" +%s 2>/dev/null) || pub_epoch=0
    if [ "$pub_epoch" -le "$now_epoch" ]; then
      cp "$f" "$dest_dir"/
    fi
  done
}
copy_due "$SRC/blog" "src/content/blog"
copy_due "$SRC/wind-blog" "src/content/wind-blog"
copy_due "$SRC/longevity-blog" "src/content/longevity-blog"

# Clean up
rm -rf "$WORK"

echo ""
echo "=== Committing... ==="
git add -A
git commit -m "Deploy all blogs, voices pages, updated layout and categories"
git push

echo ""
echo "=== Done! Railway will pick up the push and redeploy. ==="
