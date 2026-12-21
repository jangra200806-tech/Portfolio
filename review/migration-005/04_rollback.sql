-- MIGRATION 005 - CONTENT ROLLBACK PLAN
-- Review package only. NOT EXECUTED.
-- Requires a verified pre-migration backup table:
--   public.blog_posts_005_backup
-- created by the approved backup step before migration 005.
--
-- IMPORTANT:
-- * Revised migration 005 runs all ALTER TABLE and UPDATE statements in one
--   BEGIN/COMMIT transaction. If it fails before COMMIT, PostgreSQL rolls back
--   both schema and data changes; no manual restore is needed.
-- * After a successful COMMIT, rollback is a restore operation, not a rerun.
--   DO NOT rerun migration 005 to roll back.
-- * Freeze admin/content edits before restoring. Restoring an old snapshot
--   would overwrite any post-migration edits by design.
-- * This file intentionally contains no DELETE, DROP, TRUNCATE or schema
--   destruction. The three additive columns can remain in place after a
--   content rollback; the pre-005 renderer ignores extra columns.
-- * If the backup table is missing or unclear, use the verified Supabase/PITR
--   backup or full database restore instead of this script.
--
-- Run only with explicit approval. Review pre-checks and post-checks before
-- deciding whether to COMMIT or ROLLBACK.

BEGIN;

-- ============================================================================
-- 1. Pre-checks inside the transaction.
-- Expected: exactly 10 backup rows; every target slug present once.
-- ============================================================================
SELECT count(*) AS backup_rows
FROM public.blog_posts_005_backup;

SELECT k.slug, count(b.id) AS matching_rows
FROM public.blog_posts_005_backup k
LEFT JOIN public.blog_posts b ON b.id = k.id AND b.slug = k.slug
GROUP BY k.slug
ORDER BY k.slug;

-- Stop and ROLLBACK if either check is not exactly 10 / one match per slug.

-- ============================================================================
-- 2. Restore every field overwritten by migration 005.
-- ============================================================================
UPDATE public.blog_posts AS b
SET
  meta_title       = k.meta_title,
  meta_description = k.meta_description,
  focus_keyword    = k.focus_keyword,
  tags             = k.tags,
  cover_alt        = k.cover_alt,
  cover_image_alt  = k.cover_image_alt,
  content          = k.content,
  headings         = k.headings,
  internal_links   = k.internal_links,
  faqs             = k.faqs,
  read_time        = k.read_time,
  reading_time     = k.reading_time,
  author_name      = k.author_name,
  published_at     = k.published_at,
  updated_at       = k.updated_at
FROM public.blog_posts_005_backup AS k
WHERE b.id = k.id
  AND b.slug = k.slug;

-- ============================================================================
-- 3. Post-restore verification inside the transaction.
-- Expected: 10 rows, every *_matches_backup = true.
-- ============================================================================
SELECT
  k.slug,
  b.meta_title IS NOT DISTINCT FROM k.meta_title AS meta_title_matches_backup,
  b.meta_description IS NOT DISTINCT FROM k.meta_description AS meta_description_matches_backup,
  b.focus_keyword IS NOT DISTINCT FROM k.focus_keyword AS focus_keyword_matches_backup,
  b.tags IS NOT DISTINCT FROM k.tags AS tags_matches_backup,
  b.cover_alt IS NOT DISTINCT FROM k.cover_alt AS cover_alt_matches_backup,
  b.cover_image_alt IS NOT DISTINCT FROM k.cover_image_alt AS cover_image_alt_matches_backup,
  b.content IS NOT DISTINCT FROM k.content AS content_matches_backup,
  b.headings IS NOT DISTINCT FROM k.headings AS headings_matches_backup,
  b.internal_links IS NOT DISTINCT FROM k.internal_links AS internal_links_matches_backup,
  b.faqs IS NOT DISTINCT FROM k.faqs AS faqs_matches_backup,
  b.read_time IS NOT DISTINCT FROM k.read_time AS read_time_matches_backup,
  b.reading_time IS NOT DISTINCT FROM k.reading_time AS reading_time_matches_backup,
  b.author_name IS NOT DISTINCT FROM k.author_name AS author_name_matches_backup,
  b.published_at IS NOT DISTINCT FROM k.published_at AS published_at_matches_backup,
  b.updated_at IS NOT DISTINCT FROM k.updated_at AS updated_at_matches_backup
FROM public.blog_posts b
JOIN public.blog_posts_005_backup k ON k.id = b.id AND k.slug = b.slug
ORDER BY b.slug;

-- Also compare total rows before/after to confirm no row was added or removed.
SELECT
  (SELECT count(*) FROM public.blog_posts_005_backup) AS backup_rows,
  (SELECT count(*) FROM public.blog_posts) AS current_total_rows;

-- ============================================================================
-- 4. Decision point.
-- Review all results above. If every row matches and counts are correct:
--   COMMIT;
-- Otherwise:
--   ROLLBACK;
-- Both are intentionally left commented so no accidental commit occurs.
-- ============================================================================
-- COMMIT;
-- ROLLBACK;
