-- MIGRATION 005 - APPROVED BACKUP TABLE CREATION
-- Review package only. NOT EXECUTED.
--
-- User-approved stage: read-only snapshot + backup table.
-- This file performs a WRITE operation: it creates one new backup table.
-- It does NOT modify public.blog_posts or any existing table/data.
--
-- Run only after:
--   1. Preflight has passed.
--   2. The read-only snapshot query in 02_backup.sql has been run and saved.
--   3. Explicit approval for this backup-table step has been given.
--
-- Security:
-- The backup table is created in public for compatibility with the rollback
-- plan, then RLS is enabled and API roles are revoked. The SQL Editor role
-- (postgres) can still read it for verification and rollback. Do not expose
-- this backup table through the API.

-- ============================================================================
-- 0. Read-only pre-check: the backup table must not already exist.
-- Expected: NULL. If not NULL, stop; do not overwrite an existing backup.
-- ============================================================================
SELECT to_regclass('public.blog_posts_005_backup') AS backup_table_before;

BEGIN;

-- ============================================================================
-- 1. Create the backup table as a complete pre-migration snapshot.
-- This is a new table only; no existing row is changed.
-- ============================================================================
CREATE TABLE public.blog_posts_005_backup AS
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
  now() AS backup_created_at,
  to_jsonb(b) AS full_pre_migration_row
FROM public.blog_posts b
WHERE b.slug IN (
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
);

-- ============================================================================
-- 2. Guard: abort and roll back the whole backup if it is not exactly 10 rows.
-- ============================================================================
DO $$
DECLARE
  backup_row_count integer;
BEGIN
  SELECT count(*) INTO backup_row_count
  FROM public.blog_posts_005_backup;

  IF backup_row_count <> 10 THEN
    RAISE EXCEPTION 'Backup aborted: expected 10 rows, found %', backup_row_count;
  END IF;
END
$$;

-- ============================================================================
-- 3. Prevent API exposure of the backup table.
-- The SQL Editor/postgres role can still read it; anon/authenticated cannot.
-- ============================================================================
ALTER TABLE public.blog_posts_005_backup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_posts_005_backup FROM anon, authenticated;

COMMIT;

-- ============================================================================
-- 4. Post-creation verification (read-only).
-- Expected: backup_rows = 10; zero duplicate slugs; zero null full rows.
-- ============================================================================
SELECT count(*) AS backup_rows
FROM public.blog_posts_005_backup;

SELECT slug, count(*) AS rows_per_slug
FROM public.blog_posts_005_backup
GROUP BY slug
HAVING count(*) <> 1
ORDER BY slug;

SELECT count(*) AS null_full_snapshot_rows
FROM public.blog_posts_005_backup
WHERE full_pre_migration_row IS NULL;

SELECT min(backup_created_at) AS backup_created_at,
       max(backup_created_at) AS latest_row_backup_time
FROM public.blog_posts_005_backup;

-- If any verification result is unexpected, stop. Do not proceed to migration.
