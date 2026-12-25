-- MIGRATION 005 - READ-ONLY BACKUP VERIFICATION
-- Review package only. NOT EXECUTED.
-- Every statement in this file is SELECT-only.
--
-- Use this file only after the approved backup stage.
-- It does not create, change, truncate, delete or drop anything.
--
-- IMPORTANT:
-- 1. Run Section 2 first. If the expected backup table is not found, STOP and
--    report it. Do not create another backup table without new approval.
-- 2. If the discovered backup table has a different name, replace
--    public.blog_posts_005_backup in the later queries with that exact name.
-- 3. Do not run migration 005 or the language patch while reviewing this file.

-- ============================================================================
-- 1. Current database and original table structure.
-- Purpose: confirm which database is open and record the exact current
-- structure of public.blog_posts before comparing it with the backup.
-- Expected: the production database name, and the known blog_posts columns.
-- ============================================================================
SELECT current_database() AS database_name,
       current_schema() AS current_schema_name,
       current_user AS current_role_name;

SELECT ordinal_position, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'blog_posts'
ORDER BY ordinal_position;

-- ============================================================================
-- 2. Discover existing backup tables and verify the expected table name.
-- Purpose: identify any existing backup table without assuming its name.
-- Expected:
--   * expected_backup_table = public.blog_posts_005_backup
--   * candidate list contains that table
-- If expected_backup_table is NULL, STOP. Do not create a new table yet.
-- ============================================================================
SELECT to_regclass('public.blog_posts_005_backup') AS expected_backup_table;

SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_type = 'BASE TABLE'
  AND (
    table_name ILIKE '%blog_posts%backup%'
    OR table_name ILIKE '%backup%blog_posts%'
    OR table_name ILIKE '%005%backup%'
    OR table_name ILIKE '%backup%005%'
  )
ORDER BY table_schema, table_name;

-- Inspect the structure of every discovered candidate backup table.
-- Purpose: confirm the actual table name and columns before comparing data.
SELECT c.table_schema,
       c.table_name,
       c.ordinal_position,
       c.column_name,
       c.data_type,
       c.is_nullable,
       c.column_default
FROM information_schema.columns c
JOIN information_schema.tables t
  ON t.table_schema = c.table_schema
 AND t.table_name = c.table_name
WHERE t.table_type = 'BASE TABLE'
  AND (
    t.table_name ILIKE '%blog_posts%backup%'
    OR t.table_name ILIKE '%backup%blog_posts%'
    OR t.table_name ILIKE '%005%backup%'
    OR t.table_name ILIKE '%backup%005%'
  )
ORDER BY c.table_schema, c.table_name, c.ordinal_position;

-- ============================================================================
-- 3. Confirm the backup table has the expected columns.
-- Purpose: detect a missing, renamed or unexpected column before comparing
-- row data. Run only after Section 2 confirms the table exists.
-- Expected: zero rows.
-- ============================================================================
WITH expected(column_name) AS (
  VALUES
    ('id'),
    ('slug'),
    ('title'),
    ('status'),
    ('published'),
    ('excerpt'),
    ('language'),
    ('meta_title'),
    ('meta_description'),
    ('focus_keyword'),
    ('tags'),
    ('cover_alt'),
    ('cover_image_alt'),
    ('content'),
    ('headings'),
    ('internal_links'),
    ('faqs'),
    ('read_time'),
    ('reading_time'),
    ('author_name'),
    ('published_at'),
    ('updated_at'),
    ('created_at'),
    ('cover_url'),
    ('cover_image_url'),
    ('canonical_url'),
    ('backup_created_at'),
    ('full_pre_migration_row')
),
actual AS (
  SELECT column_name
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'blog_posts_005_backup'
)
SELECT 'missing_column' AS issue, e.column_name
FROM expected e
LEFT JOIN actual a ON a.column_name = e.column_name
WHERE a.column_name IS NULL
UNION ALL
SELECT 'unexpected_column' AS issue, a.column_name
FROM actual a
LEFT JOIN expected e ON e.column_name = a.column_name
WHERE e.column_name IS NULL
ORDER BY issue, column_name;

-- ============================================================================
-- 4. Row counts.
-- Purpose: compare the full original table, the original target set, and the
-- backup table.
-- Expected:
--   original_total_rows = current production total
--   original_target_rows = 10
--   backup_total_rows = 10
--   backup_target_rows = 10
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
  (SELECT count(*) FROM public.blog_posts) AS original_total_rows,
  (
    SELECT count(*)
    FROM public.blog_posts b
    JOIN targets t ON t.slug = b.slug
  ) AS original_target_rows,
  (SELECT count(*) FROM public.blog_posts_005_backup) AS backup_total_rows,
  (
    SELECT count(*)
    FROM public.blog_posts_005_backup b
    JOIN targets t ON t.slug = b.slug
  ) AS backup_target_rows;

-- ============================================================================
-- 5. Missing, extra and mismatched records.
-- Purpose: find target records missing from the backup, extra backup records,
-- and matching slugs whose IDs differ.
-- Expected: zero rows.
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
SELECT 'missing_in_backup' AS issue, t.slug
FROM targets t
LEFT JOIN public.blog_posts_005_backup b ON b.slug = t.slug
WHERE b.slug IS NULL

UNION ALL

SELECT 'extra_in_backup' AS issue, b.slug
FROM public.blog_posts_005_backup b
LEFT JOIN targets t ON t.slug = b.slug
WHERE t.slug IS NULL

UNION ALL

SELECT 'missing_in_original' AS issue, b.slug
FROM public.blog_posts_005_backup b
LEFT JOIN public.blog_posts o ON o.slug = b.slug
WHERE o.slug IS NULL

UNION ALL

SELECT 'id_mismatch' AS issue, b.slug
FROM public.blog_posts_005_backup b
JOIN public.blog_posts o ON o.slug = b.slug
WHERE o.id IS DISTINCT FROM b.id

ORDER BY issue, slug;

-- ============================================================================
-- 6. Duplicate records.
-- Purpose: confirm there is exactly one row per slug in both tables.
-- Expected: zero rows.
-- ============================================================================
SELECT 'original' AS source, slug, count(*) AS rows_per_slug
FROM public.blog_posts
GROUP BY slug
HAVING count(*) <> 1

UNION ALL

SELECT 'backup' AS source, slug, count(*) AS rows_per_slug
FROM public.blog_posts_005_backup
GROUP BY slug
HAVING count(*) <> 1

ORDER BY source, slug;

-- ============================================================================
-- 7. Record-level comparison for the 10 target posts.
-- Purpose: compare every important field between the original and the backup.
-- Expected: 10 rows; every *_matches column = true.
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
  o.id IS NOT DISTINCT FROM b.id AS id_matches,
  o.title IS NOT DISTINCT FROM b.title AS title_matches,
  o.status IS NOT DISTINCT FROM b.status AS status_matches,
  o.published IS NOT DISTINCT FROM b.published AS published_matches,
  o.excerpt IS NOT DISTINCT FROM b.excerpt AS excerpt_matches,
  o.language IS NOT DISTINCT FROM b.language AS language_matches,
  o.meta_title IS NOT DISTINCT FROM b.meta_title AS meta_title_matches,
  o.meta_description IS NOT DISTINCT FROM b.meta_description AS meta_description_matches,
  o.focus_keyword IS NOT DISTINCT FROM b.focus_keyword AS focus_keyword_matches,
  o.tags IS NOT DISTINCT FROM b.tags AS tags_matches,
  o.cover_alt IS NOT DISTINCT FROM b.cover_alt AS cover_alt_matches,
  o.cover_image_alt IS NOT DISTINCT FROM b.cover_image_alt AS cover_image_alt_matches,
  o.content IS NOT DISTINCT FROM b.content AS content_matches,
  o.headings IS NOT DISTINCT FROM b.headings AS headings_matches,
  o.internal_links IS NOT DISTINCT FROM b.internal_links AS internal_links_matches,
  o.faqs IS NOT DISTINCT FROM b.faqs AS faqs_matches,
  o.read_time IS NOT DISTINCT FROM b.read_time AS read_time_matches,
  o.reading_time IS NOT DISTINCT FROM b.reading_time AS reading_time_matches,
  o.author_name IS NOT DISTINCT FROM b.author_name AS author_name_matches,
  o.published_at IS NOT DISTINCT FROM b.published_at AS published_at_matches,
  o.updated_at IS NOT DISTINCT FROM b.updated_at AS updated_at_matches,
  o.created_at IS NOT DISTINCT FROM b.created_at AS created_at_matches,
  o.cover_url IS NOT DISTINCT FROM b.cover_url AS cover_url_matches,
  o.cover_image_url IS NOT DISTINCT FROM b.cover_image_url AS cover_image_url_matches,
  o.canonical_url IS NOT DISTINCT FROM b.canonical_url AS canonical_url_matches,
  b.full_pre_migration_row = to_jsonb(o) AS full_row_matches
FROM public.blog_posts_005_backup b
JOIN public.blog_posts o ON o.slug = b.slug
JOIN targets t ON t.slug = b.slug
ORDER BY b.slug;

-- ============================================================================
-- 8. Backup integrity checks.
-- Purpose: confirm the backup snapshot is complete and the backup table is
-- protected from API access.
-- Expected:
--   * null_full_snapshot_rows = 0
--   * empty_required_fields = 0
--   * rls_enabled = true
-- ============================================================================
SELECT
  count(*) FILTER (WHERE full_pre_migration_row IS NULL) AS null_full_snapshot_rows,
  count(*) FILTER (
    WHERE id IS NULL
       OR slug IS NULL
       OR btrim(slug) = ''
       OR title IS NULL
       OR btrim(title) = ''
       OR content IS NULL
       OR btrim(content) = ''
  ) AS empty_required_fields,
  count(*) AS backup_rows,
  min(backup_created_at) AS backup_created_at
FROM public.blog_posts_005_backup;

SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS force_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'blog_posts_005_backup';

-- Optional: show API-role grants on the backup table.
-- Expected: no anon/authenticated privileges after the approved backup script.
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'blog_posts_005_backup'
  AND grantee IN ('anon', 'authenticated')
ORDER BY grantee, privilege_type;
m