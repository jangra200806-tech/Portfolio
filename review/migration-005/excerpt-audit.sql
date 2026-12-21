-- MIGRATION 005 - READ-ONLY EXCERPT REVIEW
-- NOT EXECUTED. Do not update excerpts without separate review and approval.
--
-- Migration 005 does NOT change excerpt. Existing excerpts remain associated
-- with the rewritten posts, so they must be reviewed separately for stale
-- wording, length, uniqueness and alignment with the new article content.

-- ============================================================================
-- 1. Per-post excerpt audit.
-- Expected baseline: all 10 excerpts non-empty; duplicate_excerpt_rows = 1.
-- Review excerpt_chars, excerpt_short, excerpt_over_160, focus keyword usage,
-- and the new content preview manually before deciding whether to edit.
-- ============================================================================
WITH targets(slug) AS (
  VALUES
    ('what-is-prompt-engineering-a-simple-guide'),
    ('how-to-make-a-website-without-coding'),
    ('what-is-seo-and-how-does-it-work-a-simple-guide'),
    ('what-is-chatgpt-and-how-does-it-actually-work'),
    ('what-is-the-youtube-algorithm-and-how-it-works'),
    ('how-to-make-your-own-chatbot-with-ai'),
    ('what-is-digital-marketing-a-simple-guide-for-beginners'),
    ('why-small-businesses-in-kaithal-need-a-website'),
    ('about-naina-jangra-website-builder-social-media-manager-in-kaithal'),
    ('how-i-built-a-school-website-using-vibe-coding')
)
SELECT
  b.slug,
  b.excerpt,
  length(coalesce(b.excerpt, '')) AS excerpt_chars,
  (b.excerpt IS NULL OR length(btrim(coalesce(b.excerpt, ''))) < 20) AS excerpt_short,
  (length(coalesce(b.excerpt, '')) > 160) AS excerpt_over_160,
  coalesce(
    lower(b.excerpt) LIKE '%' || lower(coalesce(b.focus_keyword, '')) || '%'
    AND coalesce(b.focus_keyword, '') <> '',
    false
  ) AS mentions_focus_keyword,
  count(*) OVER (PARTITION BY lower(btrim(coalesce(b.excerpt, '')))) AS duplicate_excerpt_rows,
  b.meta_description,
  length(coalesce(b.meta_description, '')) AS meta_description_chars,
  left(regexp_replace(coalesce(b.content, ''), '<[^>]+>', ' ', 'g'), 240) AS new_content_preview
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
ORDER BY b.slug;

-- ============================================================================
-- 2. Summary counts.
-- ============================================================================
WITH targets(slug) AS (
  VALUES
    ('what-is-prompt-engineering-a-simple-guide'),
    ('how-to-make-a-website-without-coding'),
    ('what-is-seo-and-how-does-it-work-a-simple-guide'),
    ('what-is-chatgpt-and-how-does-it-actually-work'),
    ('what-is-the-youtube-algorithm-and-how-it-works'),
    ('how-to-make-your-own-chatbot-with-ai'),
    ('what-is-digital-marketing-a-simple-guide-for-beginners'),
    ('why-small-businesses-in-kaithal-need-a-website'),
    ('about-naina-jangra-website-builder-social-media-manager-in-kaithal'),
    ('how-i-built-a-school-website-using-vibe-coding')
),
selected AS (
  SELECT b.slug, b.excerpt, b.focus_keyword
  FROM public.blog_posts b
  JOIN targets t ON t.slug = b.slug
),
dupes AS (
  SELECT lower(btrim(coalesce(excerpt, ''))) AS ex, count(*) AS n
  FROM selected
  GROUP BY lower(btrim(coalesce(excerpt, '')))
  HAVING count(*) > 1
)
SELECT
  count(*) AS target_posts,
  count(*) FILTER (WHERE excerpt IS NULL OR length(btrim(excerpt)) < 20) AS short_or_empty,
  count(*) FILTER (WHERE length(coalesce(excerpt, '')) > 160) AS over_160,
  count(*) FILTER (
    WHERE coalesce(focus_keyword, '') <> ''
      AND lower(coalesce(excerpt, '')) LIKE '%' || lower(focus_keyword) || '%'
  ) AS mention_focus_keyword,
  (SELECT count(*) FROM dupes) AS duplicate_excerpt_groups
FROM selected;

-- ============================================================================
-- 3. Duplicate excerpt groups, if any.
-- Expected: zero rows for the current 10 posts.
-- ============================================================================
WITH targets(slug) AS (
  VALUES
    ('what-is-prompt-engineering-a-simple-guide'),
    ('how-to-make-a-website-without-coding'),
    ('what-is-seo-and-how-does-it-work-a-simple-guide'),
    ('what-is-chatgpt-and-how-does-it-actually-work'),
    ('what-is-the-youtube-algorithm-and-how-it-works'),
    ('how-to-make-your-own-chatbot-with-ai'),
    ('what-is-digital-marketing-a-simple-guide-for-beginners'),
    ('why-small-businesses-in-kaithal-need-a-website'),
    ('about-naina-jangra-website-builder-social-media-manager-in-kaithal'),
    ('how-i-built-a-school-website-using-vibe-coding')
)
SELECT lower(btrim(coalesce(b.excerpt, ''))) AS normalized_excerpt, count(*) AS posts
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
GROUP BY lower(btrim(coalesce(b.excerpt, '')))
HAVING count(*) > 1;
