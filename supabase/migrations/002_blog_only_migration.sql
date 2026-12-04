-- ============================================================================
-- BLOG-ONLY MIGRATION: Safe additions to blog_posts table
-- Run in Supabase SQL Editor
-- ============================================================================

-- First, inspect what we have (run these first to verify):
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'blog_posts'
-- ORDER BY ordinal_position;

-- ============================================================================
-- 1. ADD MISSING COLUMNS TO blog_posts (only if not exists)
-- ============================================================================

-- Core identification
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS slug TEXT;

-- Content fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS content TEXT,
  ADD COLUMN IF NOT EXISTS excerpt TEXT,
  ADD COLUMN IF NOT EXISTS headings JSONB,
  ADD COLUMN IF NOT EXISTS facts_to_check JSONB,
  ADD COLUMN IF NOT EXISTS facts_checked JSONB;

-- SEO fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS meta_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS hide_from_google BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS focus_keyword TEXT;

-- Media fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS cover_alt TEXT;

-- Organization fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT,
  ADD COLUMN IF NOT EXISTS author TEXT,
  ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS target_reader TEXT,
  ADD COLUMN IF NOT EXISTS experience_notes TEXT;

-- AI/Workflow fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS faq JSONB;

-- Scheduling & status
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Display fields
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS read_time INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0;

-- ============================================================================
-- 2. FIX STATUS/PUBLISHED CONFLICT
-- ============================================================================
-- published: boolean, true = publicly visible
-- status: text enum ('draft' | 'scheduled' | 'published')
-- Rule: published=true AND status='published' => public
-- Rule: status='draft' or status='scheduled' => private (published=false)

-- Add status column if missing (don't set default yet - handle existing data first)
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS status TEXT;

-- Backfill status based on existing published column
UPDATE blog_posts
SET status = CASE
  WHEN published = true THEN 'published'
  ELSE 'draft'
END
WHERE status IS NULL;

-- Now set default for future inserts
ALTER TABLE blog_posts ALTER COLUMN status SET DEFAULT 'draft';

-- Ensure published column exists with correct default (conditional - only if current default is true)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'blog_posts'
      AND column_name = 'published'
      AND column_default = 'true'
  ) THEN
    ALTER TABLE blog_posts ALTER COLUMN published SET DEFAULT false;
  END IF;
END $$;

-- Add CHECK constraint for status enum (allows existing NULL during backfill, then validates)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'blog_posts_status_check'
      AND conrelid = 'blog_posts'::regclass
  ) THEN
    ALTER TABLE blog_posts
    ADD CONSTRAINT blog_posts_status_check
    CHECK (status IN ('draft', 'scheduled', 'published'));
  END IF;
END $$;

-- ============================================================================
-- 3. SLUG UNIQUE CONSTRAINT (safe - handles existing duplicates)
-- ============================================================================
-- First, generate slugs for any rows missing them
UPDATE blog_posts
SET slug = lower(regexp_replace(coalesce(title, 'post'), '[^a-z0-9]+', '-', 'g'))
WHERE slug IS NULL OR slug = '';

-- Remove any duplicate slugs by appending -{id}
WITH dupes AS (
  SELECT slug, array_agg(id ORDER BY created_at) as ids
  FROM blog_posts
  GROUP BY slug
  HAVING count(*) > 1
)
UPDATE blog_posts b
SET slug = b.slug || '-' || b.id
FROM dupes d
WHERE b.slug = d.slug AND b.id != d.ids[1];

-- Now add unique constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'blog_posts_slug_key'
      AND conrelid = 'blog_posts'::regclass
  ) THEN
    ALTER TABLE blog_posts ADD CONSTRAINT blog_posts_slug_key UNIQUE (slug);
  END IF;
END $$;

-- ============================================================================
-- 4. INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts (slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_status ON blog_posts (published, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_publish_at ON blog_posts (status, publish_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_blog_posts_category_published ON blog_posts (category, published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author ON blog_posts (author);
CREATE INDEX IF NOT EXISTS idx_blog_posts_updated_at ON blog_posts (updated_at DESC);

-- ============================================================================
-- 5. RLS POLICIES (ADDITIVE ONLY - DO NOT DROP EXISTING)
-- ============================================================================

-- Enable RLS if not already enabled
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

-- Public read: only published blogs with status='published'
-- This is ADDITIVE - won't conflict with existing policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'blog_posts'
      AND policyname = 'Public read published blogs'
  ) THEN
    CREATE POLICY "Public read published blogs" ON blog_posts
      FOR SELECT USING (published = true AND status = 'published');
  END IF;
END $$;

-- Admin full access: uses existing is_admin() function
-- This is ADDITIVE - won't conflict with existing policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'blog_posts'
      AND policyname = 'Admin full access blog_posts'
  ) THEN
    CREATE POLICY "Admin full access blog_posts" ON blog_posts
      FOR ALL USING (public.is_admin());
  END IF;
END $$;

-- ============================================================================
-- 6. STORAGE BUCKET FOR BLOG IMAGES
-- ============================================================================
-- IMPORTANT: Create the storage bucket FIRST before running the policy statements below.
-- Run this in Supabase Dashboard → Storage → New Bucket:
--   Name: blog-images
--   Public bucket: Yes
--   File size limit: 10 MB (10485760 bytes)
--   Allowed MIME types: image/jpeg, image/png, image/webp, image/gif
--
-- OR run this SQL (idempotent):
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('blog-images', 'blog-images', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
-- ON CONFLICT (id) DO NOTHING;

-- Storage policies (run in SQL Editor AFTER bucket exists):
-- Public read for blog-images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Public read blog-images'
  ) THEN
    CREATE POLICY "Public read blog-images" ON storage.objects
      FOR SELECT USING (bucket_id = 'blog-images');
  END IF;
END $$;

-- Admin write for blog-images (uses existing is_admin())
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Admin write blog-images'
  ) THEN
    CREATE POLICY "Admin write blog-images" ON storage.objects
      FOR ALL USING (bucket_id = 'blog-images' AND public.is_admin());
  END IF;
END $$;

-- Authenticated users can upload (for AI agent cover uploads)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Authenticated upload blog-images'
  ) THEN
    CREATE POLICY "Authenticated upload blog-images" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'blog-images' AND auth.role() = 'authenticated');
  END IF;
END $$;

-- ============================================================================
-- 7. VERIFICATION QUERIES (run after migration)
-- ============================================================================

-- Verify all columns exist
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'blog_posts'
-- ORDER BY ordinal_position;

-- Verify constraints
-- SELECT conname, contype, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'blog_posts'::regclass;

-- Verify indexes
-- SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'blog_posts';

-- Verify RLS policies
-- SELECT policyname, cmd, qual FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'blog_posts';

-- Verify storage policies
-- SELECT policyname, cmd, qual FROM pg_policies
-- WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE '%blog-images%';

-- Verify data integrity
-- SELECT status, published, count(*) FROM blog_posts GROUP BY status, published;
-- SELECT slug, count(*) FROM blog_posts GROUP BY slug HAVING count(*) > 1;

-- Verify is_admin function exists
-- SELECT proname, prosrc FROM pg_proc WHERE proname = 'is_admin';