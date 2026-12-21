-- MIGRATION 005 - PRE-MIGRATION BACKUP
-- Review package only. NOT EXECUTED.
-- Run before the revised migration only after explicit approval.
--
-- The migration overwrites these 15 existing fields:
--   meta_title, meta_description, focus_keyword, tags,
--   cover_alt, cover_image_alt, content, headings, internal_links,
--   faqs, read_time, reading_time, author_name, published_at, updated_at
--
-- The three columns added by the migration do not exist yet in the
-- pre-migration schema, so there are no prior values for them to preserve.
-- `full_pre_migration_row` captures every column that currently exists.
-- If any of the three new columns unexpectedly already exists, it will be
-- included in `full_pre_migration_row` (and must be reviewed before approval).
--
-- ============================================================================
-- 1. READ-ONLY SNAPSHOT QUERY (safe to run only after approval; SELECT-only)
-- Save the complete result outside the database before migration.
-- Every field overwritten by the 10 UPDATE statements is explicit here.
-- Expected: 10 rows, one per target slug.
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
  b.id,
  b.slug,
  b.title,
  b.status,
  b.published,
  b.excerpt,
  b.language,

  -- Fields overwritten by migration 005
  b.meta_title,
  b.meta_description,
  b.focus_keyword,
  b.tags,
  b.cover_alt,
  b.cover_image_alt,
  b.content,
  b.headings,
  b.internal_links,
  b.faqs,
  b.read_time,
  b.reading_time,
  b.author_name,
  b.published_at,
  b.updated_at,

  -- Supporting identity/audit fields
  b.created_at,
  b.cover_url,
  b.cover_image_url,
  b.canonical_url,
  length(b.content) AS content_chars,
  md5(coalesce(b.content, '')) AS content_md5,
  md5(coalesce(b.headings::text, '')) AS headings_md5,
  md5(coalesce(b.internal_links::text, '')) AS internal_links_md5,
  md5(coalesce(b.faqs::text, '')) AS faqs_md5,

  -- Complete row snapshot of every column that currently exists
  to_jsonb(b) AS full_pre_migration_row
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
ORDER BY b.slug;

-- ============================================================================
-- 2. OPTIONAL BACKUP TABLE (WRITE OPERATION - ONLY AFTER APPROVAL)
-- This is a write; it is NOT part of the read-only review.
-- Create it before the migration in a separate approved step, outside the
-- migration transaction, so it survives a rollback.
-- Do not run this if the table already exists; preserve it instead.
-- ============================================================================
-- CREATE TABLE public.blog_posts_005_backup AS
-- SELECT
--   b.id,
--   b.slug,
--   b.title,
--   b.status,
--   b.published,
--   b.excerpt,
--   b.language,
--   b.meta_title,
--   b.meta_description,
--   b.focus_keyword,
--   b.tags,
--   b.cover_alt,
--   b.cover_image_alt,
--   b.content,
--   b.headings,
--   b.internal_links,
--   b.faqs,
--   b.read_time,
--   b.reading_time,
--   b.author_name,
--   b.published_at,
--   b.updated_at,
--   b.created_at,
--   b.cover_url,
--   b.cover_image_url,
--   b.canonical_url,
--   to_jsonb(b) AS full_pre_migration_row
-- FROM public.blog_posts b
-- WHERE b.slug IN (
--   'what-is-prompt-engineering-a-simple-guide',
--   'how-to-make-a-website-without-coding',
--   'what-is-seo-and-how-does-it-work-a-simple-guide',
--   'what-is-chatgpt-and-how-does-it-actually-work',
--   'what-is-the-youtube-algorithm-and-how-it-works',
--   'how-to-make-your-own-chatbot-with-ai',
--   'what-is-digital-marketing-a-simple-guide-for-beginners',
--   'why-small-businesses-in-kaithal-need-a-website',
--   'about-naina-jangra-website-builder-social-media-manager-in-kaithal',
--   'how-i-built-a-school-website-using-vibe-coding'
-- );

-- Verify the backup table separately after creating it:
-- SELECT count(*) AS backup_rows FROM public.blog_posts_005_backup;
-- Expected: 10 rows.
-- SELECT slug, count(*) FROM public.blog_posts_005_backup GROUP BY slug HAVING count(*) <> 1;
-- Expected: zero rows.
