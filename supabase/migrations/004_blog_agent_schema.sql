-- ============================================================================
-- PHASE 2: BLOG AGENT DATABASE SCHEMA
-- File: supabase/migrations/004_blog_agent_schema.sql
--
-- Additive, non-destructive migration for public.blog_posts.
-- Preserves existing tables, columns, policies, and blog records.
-- Does not contain service-role keys.
--
-- Naming note:
-- The guide asks for facts_checked (boolean), but the existing facts_checked
-- column is JSONB and stores the per-fact checklist. This migration keeps that
-- JSONB column and adds facts_checked_ok BOOLEAN NOT NULL DEFAULT false as the
-- publish gate. This avoids a destructive type change.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. Safety guard: blog_posts must already exist
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = 'blog_posts'
      AND n.nspname = 'public'
  ) THEN
    RAISE EXCEPTION 'public.blog_posts does not exist. Run the existing blog migration first.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE p.proname = 'is_admin'
      AND n.nspname = 'public'
  ) THEN
    RAISE EXCEPTION 'public.is_admin() does not exist. Restore the existing admin function first.';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. Ensure base columns exist (all additive)
-- ----------------------------------------------------------------------------
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS title TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS slug TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS published BOOLEAN;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

-- Legacy columns used by the current code.
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS cover_url TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS cover_alt TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS faq JSONB;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS author TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS read_time INTEGER;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ;

-- ----------------------------------------------------------------------------
-- 2. Add canonical Blog Agent fields from the guide
-- ----------------------------------------------------------------------------
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS focus_keyword TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS experience_notes TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS target_reader TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS language TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS meta_title TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS meta_description TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS excerpt TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS category TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS tags TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS cover_image_alt TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS content TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS headings JSONB;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS faqs JSONB;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS internal_links JSONB;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS facts_to_check JSONB;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS facts_checked_ok BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS status TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS hide_from_google BOOLEAN;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS author_name TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS reading_time INTEGER;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS canonical_url TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- ----------------------------------------------------------------------------
-- 3. Backfill canonical columns from legacy columns
--    Only fills NULL values. Existing content is not overwritten.
-- ----------------------------------------------------------------------------
UPDATE public.blog_posts
SET cover_image_url = cover_url
WHERE cover_image_url IS NULL
  AND cover_url IS NOT NULL;

UPDATE public.blog_posts
SET cover_image_alt = cover_alt
WHERE cover_image_alt IS NULL
  AND cover_alt IS NOT NULL;

UPDATE public.blog_posts
SET faqs = faq
WHERE faqs IS NULL
  AND faq IS NOT NULL;

UPDATE public.blog_posts
SET author_name = author
WHERE author_name IS NULL
  AND author IS NOT NULL;

UPDATE public.blog_posts
SET reading_time = read_time
WHERE reading_time IS NULL
  AND read_time IS NOT NULL;

UPDATE public.blog_posts
SET scheduled_at = publish_at
WHERE scheduled_at IS NULL
  AND publish_at IS NOT NULL;

UPDATE public.blog_posts
SET published_at = created_at
WHERE published_at IS NULL
  AND published = true;

-- Normalize only NULL status values. Existing non-null statuses are preserved.
UPDATE public.blog_posts
SET status = CASE
  WHEN published = true THEN 'published'
  ELSE 'draft'
END
WHERE status IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Defaults and database rules
-- ----------------------------------------------------------------------------
ALTER TABLE public.blog_posts
  ALTER COLUMN status SET DEFAULT 'draft';

ALTER TABLE public.blog_posts
  ALTER COLUMN published SET DEFAULT false;

ALTER TABLE public.blog_posts
  ALTER COLUMN facts_checked_ok SET DEFAULT false;

ALTER TABLE public.blog_posts
  ALTER COLUMN hide_from_google SET DEFAULT false;

ALTER TABLE public.blog_posts
  ALTER COLUMN language SET DEFAULT 'en';

ALTER TABLE public.blog_posts
  ALTER COLUMN reading_time SET DEFAULT 5;

ALTER TABLE public.blog_posts
  ALTER COLUMN updated_at SET DEFAULT now();

-- Status validation: draft, scheduled, published only.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'blog_posts_status_check'
      AND conrelid = 'public.blog_posts'::regclass
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conname = 'blog_posts_status_check'
        AND conrelid = 'public.blog_posts'::regclass
        AND pg_get_constraintdef(oid) ILIKE '%scheduled%'
    ) THEN
      RAISE EXCEPTION
        'Existing blog_posts_status_check does not allow status=scheduled. Review the existing constraint before applying this migration.';
    END IF;
  ELSE
    ALTER TABLE public.blog_posts
      ADD CONSTRAINT blog_posts_status_check
      CHECK (status IN ('draft', 'scheduled', 'published'));
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 5. Compatibility trigger: legacy <-> canonical columns
--    Existing code writes legacy names.
--    New code can write canonical names.
--    Both stay synchronized.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.blog_posts_sync_legacy_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Cover image URL
  IF NEW.cover_image_url IS NULL THEN
    NEW.cover_image_url := NEW.cover_url;
  ELSIF NEW.cover_url IS NULL THEN
    NEW.cover_url := NEW.cover_image_url;
  END IF;

  -- Cover image alt text
  IF NEW.cover_image_alt IS NULL THEN
    NEW.cover_image_alt := NEW.cover_alt;
  ELSIF NEW.cover_alt IS NULL THEN
    NEW.cover_alt := NEW.cover_image_alt;
  END IF;

  -- FAQs
  IF NEW.faqs IS NULL THEN
    NEW.faqs := NEW.faq;
  ELSIF NEW.faq IS NULL THEN
    NEW.faq := NEW.faqs;
  END IF;

  -- Author name
  IF NEW.author_name IS NULL THEN
    NEW.author_name := NEW.author;
  ELSIF NEW.author IS NULL THEN
    NEW.author := NEW.author_name;
  END IF;

  -- Reading time
  IF NEW.reading_time IS NULL THEN
    NEW.reading_time := NEW.read_time;
  ELSIF NEW.read_time IS NULL THEN
    NEW.read_time := NEW.reading_time;
  END IF;

  -- Scheduled time
  IF NEW.scheduled_at IS NULL THEN
    NEW.scheduled_at := NEW.publish_at;
  ELSIF NEW.publish_at IS NULL THEN
    NEW.publish_at := NEW.scheduled_at;
  END IF;

  -- Status and published flag must agree.
  IF NEW.status IS NULL THEN
    IF NEW.published = true THEN
      NEW.status := 'published';
    ELSE
      NEW.status := 'draft';
    END IF;
  END IF;

  IF NEW.status = 'published' THEN
    NEW.published := true;
    IF NEW.published_at IS NULL THEN
      NEW.published_at := COALESCE(NEW.created_at, now());
    END IF;
  ELSIF NEW.status IN ('draft', 'scheduled') THEN
    NEW.published := false;
  END IF;

  -- Automatic updated date.
  NEW.updated_at := now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_blog_posts_sync_legacy ON public.blog_posts;

CREATE TRIGGER trg_blog_posts_sync_legacy
BEFORE INSERT OR UPDATE ON public.blog_posts
FOR EACH ROW
EXECUTE FUNCTION public.blog_posts_sync_legacy_fields();

-- ----------------------------------------------------------------------------
-- 6. Slug uniqueness
--    Fails safely if duplicates already exist.
--    Does not rewrite or delete existing slugs.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  dup_count INTEGER;
BEGIN
  SELECT count(*)
  INTO dup_count
  FROM (
    SELECT slug
    FROM public.blog_posts
    WHERE slug IS NOT NULL
    GROUP BY slug
    HAVING count(*) > 1
  ) d;

  IF dup_count > 0 THEN
    RAISE EXCEPTION
      'Cannot add unique slug constraint: % duplicate slug value(s) exist. Resolve duplicates manually first.',
      dup_count;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'blog_posts_slug_key'
      AND conrelid = 'public.blog_posts'::regclass
  ) THEN
    ALTER TABLE public.blog_posts
      ADD CONSTRAINT blog_posts_slug_key UNIQUE (slug);
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 7. Indexes for publishing and scheduling
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at
  ON public.blog_posts (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_blog_posts_scheduled_at
  ON public.blog_posts (scheduled_at)
  WHERE status = 'scheduled';

CREATE INDEX IF NOT EXISTS idx_blog_posts_status_published
  ON public.blog_posts (status, published);

-- ----------------------------------------------------------------------------
-- 8. Row Level Security
--    Existing policies are ALTERED, not dropped.
--    Only is_admin() users may write.
--    Public reads only published + status='published'.
-- ----------------------------------------------------------------------------
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- Fix insecure legacy "auth write" policy.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'auth write'
  ) THEN
    ALTER POLICY "auth write" ON public.blog_posts
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- Fix legacy "public read" policy.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'public read'
  ) THEN
    ALTER POLICY "public read" ON public.blog_posts
      TO anon, authenticated
      USING (published = true AND status = 'published');
  END IF;
END $$;

-- Fix duplicate legacy "public_read" policy if present.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'public_read'
  ) THEN
    ALTER POLICY "public_read" ON public.blog_posts
      TO anon, authenticated
      USING (published = true AND status = 'published');
  END IF;
END $$;

-- Ensure legacy "admin_all" is admin-only if present.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'admin_all'
  ) THEN
    ALTER POLICY "admin_all" ON public.blog_posts
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- Canonical public read policy.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'Public read published blogs'
  ) THEN
    CREATE POLICY "Public read published blogs" ON public.blog_posts
      FOR SELECT
      TO anon, authenticated
      USING (published = true AND status = 'published');
  ELSE
    ALTER POLICY "Public read published blogs" ON public.blog_posts
      TO anon, authenticated
      USING (published = true AND status = 'published');
  END IF;
END $$;

-- Canonical admin full-access policy.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'blog_posts'
      AND policyname = 'Admin full access blog_posts'
  ) THEN
    CREATE POLICY "Admin full access blog_posts" ON public.blog_posts
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  ELSE
    ALTER POLICY "Admin full access blog_posts" ON public.blog_posts
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- Fail safely if any non-admin write policy remains on blog_posts.
DO $$
DECLARE
  bad_policies TEXT;
BEGIN
  SELECT string_agg(policyname, ', ' ORDER BY policyname)
  INTO bad_policies
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'blog_posts'
    AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    AND (
      (COALESCE(qual, '') <> '' AND COALESCE(qual, '') NOT ILIKE '%is_admin%')
      OR (COALESCE(with_check, '') <> '' AND COALESCE(with_check, '') NOT ILIKE '%is_admin%')
    );

  IF bad_policies IS NOT NULL THEN
    RAISE EXCEPTION
      'Non-admin write policy remains on blog_posts: %. Review RLS before applying.',
      bad_policies;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 9. Storage: blog-images bucket and admin-only write policies
--    Images are stored as URLs only; no binary image data in Postgres.
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'blog-images',
  'blog-images',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public read blog-images'
  ) THEN
    CREATE POLICY "Public read blog-images" ON storage.objects
      FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'blog-images');
  ELSE
    ALTER POLICY "Public read blog-images" ON storage.objects
      TO anon, authenticated
      USING (bucket_id = 'blog-images');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Admin write blog-images'
  ) THEN
    CREATE POLICY "Admin write blog-images" ON storage.objects
      FOR ALL
      TO authenticated
      USING (bucket_id = 'blog-images' AND public.is_admin())
      WITH CHECK (bucket_id = 'blog-images' AND public.is_admin());
  ELSE
    ALTER POLICY "Admin write blog-images" ON storage.objects
      TO authenticated
      USING (bucket_id = 'blog-images' AND public.is_admin())
      WITH CHECK (bucket_id = 'blog-images' AND public.is_admin());
  END IF;
END $$;

-- Fix any legacy policy that allowed every authenticated user to upload.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Authenticated upload blog-images'
  ) THEN
    ALTER POLICY "Authenticated upload blog-images" ON storage.objects
      TO authenticated
      USING (bucket_id = 'blog-images' AND public.is_admin())
      WITH CHECK (bucket_id = 'blog-images' AND public.is_admin());
  END IF;
END $$;

-- Fail safely if any non-admin write policy remains for blog-images.
DO $$
DECLARE
  bad_policies TEXT;
BEGIN
  SELECT string_agg(policyname, ', ' ORDER BY policyname)
  INTO bad_policies
  FROM pg_policies
  WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    AND (
      COALESCE(qual, '') ILIKE '%blog-images%'
      OR COALESCE(with_check, '') ILIKE '%blog-images%'
    )
    AND (
      (COALESCE(qual, '') <> '' AND COALESCE(qual, '') NOT ILIKE '%is_admin%')
      OR (COALESCE(with_check, '') <> '' AND COALESCE(with_check, '') NOT ILIKE '%is_admin%')
    );

  IF bad_policies IS NOT NULL THEN
    RAISE EXCEPTION
      'Non-admin write policy remains for blog-images: %. Review storage RLS before applying.',
      bad_policies;
  END IF;
END $$;

COMMIT;

-- ============================================================================
-- VERIFICATION (run manually after COMMIT)
-- ============================================================================

-- Columns
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'blog_posts'
-- ORDER BY ordinal_position;

-- Status distribution
-- SELECT status, published, count(*)
-- FROM public.blog_posts
-- GROUP BY status, published;

-- Duplicate slugs (should return 0 rows)
-- SELECT slug, count(*)
-- FROM public.blog_posts
-- WHERE slug IS NOT NULL
-- GROUP BY slug
-- HAVING count(*) > 1;

-- Policies
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'blog_posts'
-- ORDER BY policyname;

-- Storage policies
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'storage' AND tablename = 'objects'
--   AND policyname LIKE '%blog-images%';

-- Trigger
-- SELECT tgname, tgrelid::regclass
-- FROM pg_trigger
-- WHERE tgrelid = 'public.blog_posts'::regclass
--   AND NOT tgisinternal;