-- MIGRATION 005 - READ-ONLY PREFLIGHT QUERIES
-- Review package only. NOT EXECUTED.
-- Do not run in production without explicit approval.
-- Every statement in this file is SELECT-only.

-- ============================================================================
-- 0. Record the PostgreSQL server version.
-- ALTER TABLE ... ADD COLUMN IF NOT EXISTS is supported on PostgreSQL 9.6+.
-- Confirm the approved target server meets this before applying.
-- ============================================================================
SELECT current_setting('server_version') AS server_version,
       current_setting('transaction_read_only') AS transaction_read_only;

-- ============================================================================
-- 1. Confirm the target table exists.
-- Expected: public.blog_posts (not null).
-- ============================================================================
SELECT to_regclass('public.blog_posts') AS blog_posts_table;

-- ============================================================================
-- 2. Confirm every column the migration reads or writes already exists,
--    except the three columns that the migration is intended to add.
-- Expected: zero rows.
-- ============================================================================
WITH required(column_name) AS (
  VALUES
    ('id'), ('slug'), ('meta_title'), ('meta_description'),
    ('focus_keyword'), ('tags'), ('cover_alt'), ('cover_image_alt'),
    ('content'), ('headings'), ('internal_links'), ('faqs'),
    ('read_time'), ('reading_time'), ('author_name'),
    ('published_at'), ('created_at'), ('updated_at')
)
SELECT r.column_name AS missing_prerequisite
FROM required r
LEFT JOIN information_schema.columns c
  ON c.table_schema = 'public'
 AND c.table_name = 'blog_posts'
 AND c.column_name = r.column_name
WHERE c.column_name IS NULL
ORDER BY r.column_name;

-- ============================================================================
-- 3. Inspect the three intended-new columns if they already exist.
-- Expected pre-migration: zero rows.
-- If any row appears, review its type/nullability before approval.
-- Expected when present:
--   external_references = jsonb, nullable
--   cover_image_width   = integer, nullable
--   cover_image_height  = integer, nullable
-- ============================================================================
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'blog_posts'
  AND column_name IN (
    'external_references',
    'cover_image_width',
    'cover_image_height'
  )
ORDER BY column_name;

-- ============================================================================
-- 4. Verify each migration target slug exists exactly once.
-- Expected: all 10 rows have matching_rows = 1 and status = OK.
-- Any FAIL_MISSING or FAIL_DUPLICATE row is a blocker.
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
counts AS (
  SELECT
    t.slug,
    count(b.id) AS matching_rows,
    array_agg(b.id ORDER BY b.id) FILTER (WHERE b.id IS NOT NULL) AS matching_ids,
    array_agg(b.published ORDER BY b.id) FILTER (WHERE b.id IS NOT NULL) AS published_flags,
    array_agg(b.status ORDER BY b.id) FILTER (WHERE b.id IS NOT NULL) AS status_flags
  FROM targets t
  LEFT JOIN public.blog_posts b ON b.slug = t.slug
  GROUP BY t.slug
)
SELECT
  slug,
  matching_rows,
  matching_ids,
  published_flags,
  status_flags,
  CASE
    WHEN matching_rows = 1 THEN 'OK'
    WHEN matching_rows = 0 THEN 'FAIL_MISSING'
    ELSE 'FAIL_DUPLICATE'
  END AS status
FROM counts
ORDER BY slug;

-- Compact pass/fail summary for query 4.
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
counts AS (
  SELECT t.slug, count(b.id) AS matching_rows
  FROM targets t
  LEFT JOIN public.blog_posts b ON b.slug = t.slug
  GROUP BY t.slug
)
SELECT
  count(*) AS target_slugs,
  count(*) FILTER (WHERE matching_rows = 1) AS slugs_ok,
  count(*) FILTER (WHERE matching_rows = 0) AS slugs_missing,
  count(*) FILTER (WHERE matching_rows > 1) AS slugs_duplicated,
  count(*) FILTER (WHERE matching_rows <> 1) AS blocker_count
FROM counts;

-- ============================================================================
-- 5. Record baseline row counts before migration.
-- Expected: target_rows = 10; total_rows is the benchmark for postflight.
-- non_target_rows are posts outside the migration scope and must remain untouched.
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
  count(*) FILTER (WHERE EXISTS (SELECT 1 FROM targets t WHERE t.slug = b.slug)) AS target_rows,
  count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM targets t WHERE t.slug = b.slug)) AS non_target_rows,
  count(*) AS total_rows
FROM public.blog_posts b;

-- ============================================================================
-- 6. Record current language distribution and target-post language values.
-- Migration 005 does NOT change language. Expected current target value: en.
-- This is a known SEO follow-up, not a migration failure.
-- ============================================================================
SELECT language, count(*) AS posts
FROM public.blog_posts
GROUP BY language
ORDER BY language;

SELECT slug, language
FROM public.blog_posts
WHERE slug IN (
  'what-is-prompt-engineering-a-simple-guide',
  'how-to-make-a-website-without-coding',
  'what-is-seo-and-how-does-it-work-a-simple-guide',
  'what-is-chatgpt-and-how-does-it-actually-work',
  'what-is-the-youtube-algorithm-and-how-it-works',
  'how-to-make-your-own-chatbot-with-ai',
  'what-is-digital-marketing-a-simple-guide-for-beginners',
  'why-small-businesses-in-kaithal-need-a-website',
  'about-naina-jangra-website-builder-social-media-manager-in-kaithal',
  'how-i-built-a-school-website-using-vibe-coding'
)
ORDER BY slug;

-- ============================================================================
-- 7. Inspect excerpts and locate potential staleness before migration.
-- Migration 005 does NOT update excerpt. This query is informational only.
-- Full excerpt review query is in excerpt-audit.sql.
-- ============================================================================
SELECT slug, length(excerpt) AS excerpt_chars, excerpt
FROM public.blog_posts
WHERE slug IN (
  'what-is-prompt-engineering-a-simple-guide',
  'how-to-make-a-website-without-coding',
  'what-is-seo-and-how-does-it-work-a-simple-guide',
  'what-is-chatgpt-and-how-does-it-actually-work',
  'what-is-the-youtube-algorithm-and-how-it-works',
  'how-to-make-your-own-chatbot-with-ai',
  'what-is-digital-marketing-a-simple-guide-for-beginners',
  'why-small-businesses-in-kaithal-need-a-website',
  'about-naina-jangra-website-builder-social-media-manager-in-kaithal',
  'how-i-built-a-school-website-using-vibe-coding'
)
ORDER BY slug;
