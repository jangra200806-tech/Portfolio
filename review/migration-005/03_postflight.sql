-- MIGRATION 005 - POST-MIGRATION VERIFICATION
-- Review package only. NOT EXECUTED.
-- All queries are SELECT-only. Run only after the migration is committed and
-- only after explicit approval for that verification step.

-- ============================================================================
-- 1. Confirm the three new columns exist with the expected types.
-- Expected: 3 rows.
--   external_references | jsonb   | YES | NULL
--   cover_image_width   | integer | YES | NULL
--   cover_image_height  | integer | YES | NULL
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
-- 2. Verify the exact expected values for all 10 migrated rows.
-- Expected: 10 rows, every row_status = OK and every *_ok column = true.
-- ============================================================================
WITH expected(
  slug, meta_title_len, meta_description_len, read_min,
  img_w, img_h, headings_count, links_count, refs_count, faqs_count
) AS (
  VALUES
    ('what-is-prompt-engineering-a-simple-guide', 50, 131, 4, 1200, 628, 10, 3, 2, 3),
    ('how-to-make-a-website-without-coding', 49, 147, 3, 596, 335, 13, 3, 2, 3),
    ('what-is-seo-and-how-does-it-work-a-simple-guide', 44, 147, 3, 1774, 887, 10, 3, 3, 3),
    ('what-is-chatgpt-and-how-does-it-actually-work', 50, 146, 3, 738, 414, 7, 3, 2, 3),
    ('what-is-the-youtube-algorithm-and-how-it-works', 55, 152, 3, 1184, 666, 10, 3, 2, 3),
    ('how-to-make-your-own-chatbot-with-ai', 47, 153, 3, 738, 387, 7, 4, 3, 3),
    ('what-is-digital-marketing-a-simple-guide-for-beginners', 48, 154, 4, 547, 365, 14, 4, 3, 3),
    ('why-small-businesses-in-kaithal-need-a-website', 51, 149, 3, 678, 452, 8, 4, 3, 3),
    ('about-naina-jangra-website-builder-social-media-manager-in-kaithal', 46, 146, 3, 1086, 1448, 10, 8, 2, 3),
    ('how-i-built-a-school-website-using-vibe-coding', 45, 151, 4, 605, 330, 11, 5, 3, 3)
),
checks AS (
  SELECT
    e.slug,
    b.id,
    b.meta_title,
    b.meta_description,
    b.read_time,
    b.reading_time,
    b.cover_image_width,
    b.cover_image_height,
    b.headings,
    b.internal_links,
    b.external_references,
    b.faqs,
    coalesce(length(b.meta_title) = e.meta_title_len, false) AS meta_title_len_ok,
    coalesce(length(b.meta_description) = e.meta_description_len, false) AS meta_description_len_ok,
    coalesce(b.read_time = e.read_min AND b.reading_time = e.read_min, false) AS read_time_ok,
    coalesce(b.cover_image_width = e.img_w AND b.cover_image_height = e.img_h, false) AS dims_ok,
    CASE WHEN jsonb_typeof(b.headings) = 'array'
         THEN jsonb_array_length(b.headings) = e.headings_count
         ELSE false END AS headings_ok,
    CASE WHEN jsonb_typeof(b.internal_links) = 'array'
         THEN jsonb_array_length(b.internal_links) = e.links_count
         ELSE false END AS internal_links_ok,
    CASE WHEN jsonb_typeof(b.external_references) = 'array'
         THEN jsonb_array_length(b.external_references) = e.refs_count
         ELSE false END AS refs_ok,
    CASE WHEN jsonb_typeof(b.faqs) = 'array'
         THEN jsonb_array_length(b.faqs) = e.faqs_count
         ELSE false END AS faqs_ok,
    coalesce(length(b.content) > 2500 AND b.content LIKE '%<h2%', false) AS content_ok,
    coalesce(length(btrim(b.author_name)) > 0, false) AS author_ok,
    coalesce(b.updated_at IS NOT NULL, false) AS updated_at_ok
  FROM expected e
  LEFT JOIN public.blog_posts b ON b.slug = e.slug
)
SELECT
  slug,
  CASE
    WHEN id IS NULL THEN 'FAIL_MISSING'
    WHEN meta_title_len_ok
     AND meta_description_len_ok
     AND read_time_ok
     AND dims_ok
     AND headings_ok
     AND internal_links_ok
     AND refs_ok
     AND faqs_ok
     AND content_ok
     AND author_ok
     AND updated_at_ok
    THEN 'OK'
    ELSE 'FAIL_VALUES'
  END AS row_status,
  meta_title_len_ok,
  meta_description_len_ok,
  read_time_ok,
  dims_ok,
  headings_ok,
  internal_links_ok,
  refs_ok,
  faqs_ok,
  content_ok,
  author_ok,
  updated_at_ok
FROM checks
ORDER BY slug;

-- ============================================================================
-- 3. Confirm the new columns were not populated outside the 10 target posts.
-- Expected: outside_target_rows_with_new_data = 0.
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
  count(*) FILTER (
    WHERE NOT EXISTS (SELECT 1 FROM targets t WHERE t.slug = b.slug)
      AND (
        b.external_references IS NOT NULL
        OR b.cover_image_width IS NOT NULL
        OR b.cover_image_height IS NOT NULL
      )
  ) AS outside_target_rows_with_new_data,
  count(*) FILTER (
    WHERE NOT EXISTS (SELECT 1 FROM targets t WHERE t.slug = b.slug)
  ) AS non_target_rows
FROM public.blog_posts b;

-- ============================================================================
-- 4. Confirm row counts match the preflight baseline.
-- Expected: target_rows = 10; total_rows equals preflight total_rows.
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
-- 5. Confirm there are no duplicate slugs among target posts.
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
SELECT b.slug, count(*) AS rows_per_slug
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
GROUP BY b.slug
HAVING count(*) <> 1
ORDER BY b.slug;

-- ============================================================================
-- 6. Validate headings and internal link JSON shapes.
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
),
items AS (
  SELECT
    b.slug,
    'heading' AS item_type,
    h.ord,
    h.item
  FROM public.blog_posts b
  JOIN targets t ON t.slug = b.slug
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(b.headings) = 'array' THEN b.headings ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS h(item, ord)
  UNION ALL
  SELECT
    b.slug,
    'internal_link' AS item_type,
    l.ord,
    l.item
  FROM public.blog_posts b
  JOIN targets t ON t.slug = b.slug
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(b.internal_links) = 'array' THEN b.internal_links ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS l(item, ord)
)
SELECT slug, item_type, ord, item
FROM items
WHERE jsonb_typeof(item) <> 'object'
   OR (
     item_type = 'heading'
     AND (
       coalesce(item->>'text', '') = ''
       OR coalesce(item->>'level', '') NOT IN ('2', '3')
     )
   )
   OR (
     item_type = 'internal_link'
     AND (
       coalesce(item->>'url', '') = ''
       OR coalesce(item->>'anchor_text', '') = ''
     )
   )
ORDER BY slug, item_type, ord;

-- ============================================================================
-- 7. Validate external_references JSON shape.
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
SELECT b.slug, r.ord, r.item
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(b.external_references) = 'array'
       THEN b.external_references ELSE '[]'::jsonb END
) WITH ORDINALITY AS r(item, ord)
WHERE jsonb_typeof(r.item) <> 'object'
   OR coalesce(r.item->>'title', '') = ''
   OR coalesce(r.item->>'url', '') !~ '^https://'
   OR coalesce(r.item->>'publisher', '') = ''
ORDER BY b.slug, r.ord;

-- ============================================================================
-- 8. Validate faqs JSON shape.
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
SELECT b.slug, f.ord, f.item
FROM public.blog_posts b
JOIN targets t ON t.slug = b.slug
CROSS JOIN LATERAL jsonb_array_elements(
  CASE WHEN jsonb_typeof(b.faqs) = 'array' THEN b.faqs ELSE '[]'::jsonb END
) WITH ORDINALITY AS f(item, ord)
WHERE jsonb_typeof(f.item) <> 'object'
   OR coalesce(f.item->>'question', '') = ''
   OR coalesce(f.item->>'answer', '') = ''
ORDER BY b.slug, f.ord;

-- ============================================================================
-- 9. Language check (expected pending follow-up, not a migration failure).
-- Migration 005 does not update language. Expected target value after 005: en.
-- The API/agent language fix is prepared separately in language-fix.patch.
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
-- 10. Excerpt check (expected pending review, not a migration failure).
-- Migration 005 does not update excerpt.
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

-- ============================================================================
-- 11. Optional backup comparison only if the backup table was created.
-- Uncomment only after confirming public.blog_posts_005_backup exists.
-- Expected: 10 joined rows, all fields_changed_from_backup = true.
-- ============================================================================
-- SELECT
--   k.slug,
--   b.updated_at AS post_updated_at,
--   k.updated_at AS backup_updated_at,
--   (to_jsonb(b) IS DISTINCT FROM k.full_pre_migration_row) AS row_changed,
--   (b.content IS DISTINCT FROM k.content) AS content_changed,
--   (b.meta_title IS DISTINCT FROM k.meta_title) AS meta_title_changed
-- FROM public.blog_posts_005_backup k
-- JOIN public.blog_posts b ON b.id = k.id AND b.slug = k.slug
-- ORDER BY k.slug;
