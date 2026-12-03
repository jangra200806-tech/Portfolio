-- Supabase Migration: Add Missing Columns for Portfolio Admin
-- Run this in Supabase SQL Editor (Project → SQL Editor → New Query)
-- This script is SAFE: only adds columns, creates indexes, and sets up RLS policies
-- It does NOT delete or overwrite any existing data.

-- ============================================================================
-- 1. blog_posts table - add missing columns (25 fields for AI Blog Agent)
-- ============================================================================
ALTER TABLE IF EXISTS blog_posts
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS cover_alt TEXT,
  ADD COLUMN IF NOT EXISTS read_time INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW(),
  -- SEO fields
  ADD COLUMN IF NOT EXISTS meta_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS og_image TEXT,
  ADD COLUMN IF NOT EXISTS og_title TEXT,
  ADD COLUMN IF NOT EXISTS og_description TEXT,
  ADD COLUMN IF NOT EXISTS twitter_card TEXT DEFAULT 'summary_large_image',
  ADD COLUMN IF NOT EXISTS twitter_title TEXT,
  ADD COLUMN IF NOT EXISTS twitter_description TEXT,
  ADD COLUMN IF NOT EXISTS twitter_image TEXT,
  ADD COLUMN IF NOT EXISTS schema_type TEXT DEFAULT 'BlogPosting',
  -- Content organization
  ADD COLUMN IF NOT EXISTS tags TEXT,
  ADD COLUMN IF NOT EXISTS faq JSONB,
  ADD COLUMN IF NOT EXISTS related_posts TEXT,
  ADD COLUMN IF NOT EXISTS author_override TEXT,
  -- Scheduling & status
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ;

-- Unique constraint on slug (for SEO-friendly URLs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'blog_posts_slug_key'
  ) THEN
    ALTER TABLE blog_posts ADD CONSTRAINT blog_posts_slug_key UNIQUE (slug);
  END IF;
END $$;

-- Index for published posts ordering
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_sort
  ON blog_posts (published, sort, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_blog_posts_slug
  ON blog_posts (slug);

-- Additional indexes for scheduling and status
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_publish
  ON blog_posts (status, publish_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_blog_posts_category_published
  ON blog_posts (category, published, created_at DESC);

-- ============================================================================
-- 2. profile table - add missing columns (single row, id=1)
-- ============================================================================
ALTER TABLE IF EXISTS profile
  ADD COLUMN IF NOT EXISTS about_eyebrow TEXT DEFAULT 'Who I am',
  ADD COLUMN IF NOT EXISTS about_heading TEXT DEFAULT 'Turning ideas into digital reality',
  ADD COLUMN IF NOT EXISTS about_badge TEXT DEFAULT 'Digital Marketing with AI',
  ADD COLUMN IF NOT EXISTS about TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS linkedin TEXT,
  ADD COLUMN IF NOT EXISTS github TEXT,
  ADD COLUMN IF NOT EXISTS photo_url TEXT,
  ADD COLUMN IF NOT EXISTS about_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS intro TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure single row with id=1
INSERT INTO profile (id, name)
VALUES (1, 'Naina Jangra')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. site_settings table - add missing columns (single row, id=1)
-- ============================================================================
ALTER TABLE IF EXISTS site_settings
  ADD COLUMN IF NOT EXISTS site_title TEXT DEFAULT 'Naina Jangra | Website Developer in Kaithal, Haryana',
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS footer_text TEXT DEFAULT '© 2026 Naina Jangra. Made in Kaithal, Haryana.',
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT DEFAULT '917082014381',
  ADD COLUMN IF NOT EXISTS contact_email TEXT DEFAULT 'nainajangra009@gmail.com',
  ADD COLUMN IF NOT EXISTS skill_chips TEXT,
  ADD COLUMN IF NOT EXISTS maintenance BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

INSERT INTO site_settings (id, site_title)
VALUES (1, 'Naina Jangra | Website Developer in Kaithal, Haryana')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. skills table - add missing columns
-- ============================================================================
ALTER TABLE IF EXISTS skills
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS tag TEXT,
  ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_skills_published_sort
  ON skills (published, sort, category);

-- ============================================================================
-- 5. projects table - add missing columns
-- ============================================================================
ALTER TABLE IF EXISTS projects
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT,
  ADD COLUMN IF NOT EXISTS live_url TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_projects_published_sort
  ON projects (published, sort);

-- ============================================================================
-- 6. gallery_items table - add missing columns (services & goals)
-- ============================================================================
ALTER TABLE IF EXISTS gallery_items
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_gallery_items_cat_published_sort
  ON gallery_items (category, published, sort);

-- ============================================================================
-- 7. education table - add missing columns
-- ============================================================================
ALTER TABLE IF EXISTS education
  ADD COLUMN IF NOT EXISTS degree TEXT,
  ADD COLUMN IF NOT EXISTS institute TEXT,
  ADD COLUMN IF NOT EXISTS period TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_education_published_sort
  ON education (published, sort);

-- ============================================================================
-- 8. experience table - add missing columns
-- ============================================================================
ALTER TABLE IF EXISTS experience
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS company TEXT,
  ADD COLUMN IF NOT EXISTS period TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_experience_published_sort
  ON experience (published, sort);

-- ============================================================================
-- 9. certificates table - add missing columns
-- ============================================================================
ALTER TABLE IF NOT EXISTS certificates
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS issuer TEXT,
  ADD COLUMN IF NOT EXISTS issued_on TEXT,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS link TEXT,
  ADD COLUMN IF NOT EXISTS sort INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_certificates_published_sort
  ON certificates (published, sort);

-- ============================================================================
-- 10. contact_messages table - add missing columns
-- ============================================================================
ALTER TABLE IF EXISTS contact_messages
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_contact_messages_read_created
  ON contact_messages (is_read, created_at DESC);

-- ============================================================================
-- 11. Enable RLS (Row Level Security) on all tables
-- ============================================================================
ALTER TABLE profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE education ENABLE ROW LEVEL SECURITY;
ALTER TABLE experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 12. RLS Policies - Public read access for published content
-- ============================================================================

-- profile: public can read the single row
DROP POLICY IF EXISTS "Public read profile" ON profile;
CREATE POLICY "Public read profile" ON profile
  FOR SELECT USING (true);

-- site_settings: public can read
DROP POLICY IF EXISTS "Public read site_settings" ON site_settings;
CREATE POLICY "Public read site_settings" ON site_settings
  FOR SELECT USING (true);

-- skills: public reads published
DROP POLICY IF EXISTS "Public read published skills" ON skills;
CREATE POLICY "Public read published skills" ON skills
  FOR SELECT USING (published = true);

-- projects: public reads published
DROP POLICY IF EXISTS "Public read published projects" ON projects;
CREATE POLICY "Public read published projects" ON projects
  FOR SELECT USING (published = true);

-- gallery_items (services/goals): public reads published
DROP POLICY IF EXISTS "Public read published gallery" ON gallery_items;
CREATE POLICY "Public read published gallery" ON gallery_items
  FOR SELECT USING (published = true);

-- education: public reads published
DROP POLICY IF EXISTS "Public read published education" ON education;
CREATE POLICY "Public read published education" ON education
  FOR SELECT USING (published = true);

-- experience: public reads published
DROP POLICY IF EXISTS "Public read published experience" ON experience;
CREATE POLICY "Public read published experience" ON experience
  FOR SELECT USING (published = true);

-- certificates: public reads published
DROP POLICY IF EXISTS "Public read published certificates" ON certificates;
CREATE POLICY "Public read published certificates" ON certificates
  FOR SELECT USING (published = true);

-- blog_posts: public reads published
DROP POLICY IF EXISTS "Public read published blog_posts" ON blog_posts;
CREATE POLICY "Public read published blog_posts" ON blog_posts
  FOR SELECT USING (published = true);

-- contact_messages: public can INSERT (contact form), admin reads all
DROP POLICY IF EXISTS "Public insert contact_messages" ON contact_messages;
CREATE POLICY "Public insert contact_messages" ON contact_messages
  FOR INSERT WITH CHECK (true);

-- ============================================================================
-- 13. Admin RLS Policies - Full access for authenticated admins
-- Uses the is_admin() function (must exist in database)
-- ============================================================================

-- Admin full access to profile
DROP POLICY IF EXISTS "Admin full access profile" ON profile;
CREATE POLICY "Admin full access profile" ON profile
  FOR ALL USING (public.is_admin());

-- Admin full access to site_settings
DROP POLICY IF EXISTS "Admin full access site_settings" ON site_settings;
CREATE POLICY "Admin full access site_settings" ON site_settings
  FOR ALL USING (public.is_admin());

-- Admin full access to skills
DROP POLICY IF EXISTS "Admin full access skills" ON skills;
CREATE POLICY "Admin full access skills" ON skills
  FOR ALL USING (public.is_admin());

-- Admin full access to projects
DROP POLICY IF EXISTS "Admin full access projects" ON projects;
CREATE POLICY "Admin full access projects" ON projects
  FOR ALL USING (public.is_admin());

-- Admin full access to gallery_items
DROP POLICY IF EXISTS "Admin full access gallery_items" ON gallery_items;
CREATE POLICY "Admin full access gallery_items" ON gallery_items
  FOR ALL USING (public.is_admin());

-- Admin full access to education
DROP POLICY IF EXISTS "Admin full access education" ON education;
CREATE POLICY "Admin full access education" ON education
  FOR ALL USING (public.is_admin());

-- Admin full access to experience
DROP POLICY IF EXISTS "Admin full access experience" ON experience;
CREATE POLICY "Admin full access experience" ON experience
  FOR ALL USING (public.is_admin());

-- Admin full access to certificates
DROP POLICY IF EXISTS "Admin full access certificates" ON certificates;
CREATE POLICY "Admin full access certificates" ON certificates
  FOR ALL USING (public.is_admin());

-- Admin full access to blog_posts
DROP POLICY IF EXISTS "Admin full access blog_posts" ON blog_posts;
CREATE POLICY "Admin full access blog_posts" ON blog_posts
  FOR ALL USING (public.is_admin());

-- Admin full access to contact_messages
DROP POLICY IF EXISTS "Admin full access contact_messages" ON contact_messages;
CREATE POLICY "Admin full access contact_messages" ON contact_messages
  FOR ALL USING (public.is_admin());

-- ============================================================================
-- 14. Storage bucket 'media' for images (run in Supabase Storage UI if needed)
-- ============================================================================
-- This SQL creates the bucket if using Supabase's storage API:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true)
-- ON CONFLICT (id) DO NOTHING;
--
-- Storage policies (run in Supabase SQL Editor):
-- DROP POLICY IF EXISTS "Public read media" ON storage.objects;
-- CREATE POLICY "Public read media" ON storage.objects
--   FOR SELECT USING (bucket_id = 'media');
--
-- DROP POLICY IF EXISTS "Admin write media" ON storage.objects;
-- CREATE POLICY "Admin write media" ON storage.objects
--   FOR ALL USING (bucket_id = 'media' AND public.is_admin());

-- ============================================================================
-- 15. Helper function: is_admin() - MUST EXIST for admin panel to work
-- ============================================================================
-- If you get "is_admin() function not found" error, run this:
--
-- CREATE OR REPLACE FUNCTION public.is_admin()
-- RETURNS BOOLEAN
-- LANGUAGE plpgsql
-- SECURITY DEFINER
-- AS $$
-- DECLARE
--   user_id UUID := auth.uid();
--   is_admin_user BOOLEAN := false;
-- BEGIN
--   -- Check if user is in admins table
--   SELECT EXISTS (
--     SELECT 1 FROM public.admins WHERE user_id = auth.uid()
--   ) INTO is_admin_user;
--
--   -- Fallback: check if user email matches admin email in profile
--   IF NOT is_admin_user THEN
--     SELECT EXISTS (
--       SELECT 1 FROM public.profile
--       WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
--     ) INTO is_admin_user;
--   END IF;
--
--   RETURN is_admin_user;
-- END;
-- $$;
--
-- GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ============================================================================
-- 16. Create admins table for proper admin management
-- ============================================================================
CREATE TABLE IF NOT EXISTS admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin read admins" ON admins;
CREATE POLICY "Admin read admins" ON admins
  FOR SELECT USING (public.is_admin());

-- Add yourself as admin (replace with your Supabase Auth user ID):
-- INSERT INTO admins (user_id) VALUES ('your-user-id-here')
-- ON CONFLICT DO NOTHING;

-- ============================================================================
-- VERIFICATION QUERIES (run after migration to confirm)
-- ============================================================================
-- Check all tables exist and have required columns:
-- SELECT table_name, column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name IN ('profile','site_settings','skills','projects','gallery_items',
--                      'education','experience','certificates','blog_posts','contact_messages')
-- ORDER BY table_name, ordinal_position;

-- Check RLS enabled:
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public';

-- Check policies:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies WHERE schemaname='public' ORDER BY tablename, policyname;