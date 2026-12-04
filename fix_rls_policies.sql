-- ============================================================================
-- FIX EXISTING blog_posts RLS POLICIES
-- Run AFTER status column exists (from 002_blog_only_migration.sql)
-- ============================================================================

-- Current problematic policies:
-- 1. "auth write"  — ALL — authenticated — USING(true) WITH CHECK(true)  ← INSECURE: any auth user can write
-- 2. "public read" — SELECT — anon, authenticated — published=true        ← MISSING status='published'
-- 3. "admin_all"   — ALL — authenticated — is_admin()                     ← OK
-- 4. "public_read" — SELECT — anon, authenticated — published=true        ← DUPLICATE of #2

-- ============================================================================
-- 1. RESTRICT "auth write" TO ADMINS ONLY (INSERT, UPDATE, DELETE)
-- ============================================================================
-- Change from USING(true) WITH CHECK(true) to USING(is_admin()) WITH CHECK(is_admin())
-- Keep as ALL for simplicity (admins get full access; non-admins fall through to other policies)
ALTER POLICY "auth write" ON blog_posts
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 2. UPDATE "public read" TO REQUIRE BOTH published=true AND status='published'
-- ============================================================================
ALTER POLICY "public read" ON blog_posts
  USING (published = true AND status = 'published');

-- ============================================================================
-- 3. DROP DUPLICATE "public_read" POLICY
-- ============================================================================
DROP POLICY IF EXISTS "public_read" ON blog_posts;

-- ============================================================================
-- 4. VERIFY FINAL POLICY STATE (run after migration)
-- ============================================================================
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'blog_posts'
-- ORDER BY policyname;

-- Expected final policies:
-- 1. "admin_all"      — ALL — authenticated — is_admin()
-- 2. "auth write"     — ALL — authenticated — is_admin()     (restricted)
-- 3. "public read"    — SELECT — anon, authenticated — published=true AND status='published'

-- Security model:
-- - Anonymous users: can only SELECT published posts (via "public read")
-- - Authenticated non-admins: can only SELECT published posts (via "public read")
-- - Admins (is_admin()=true): full CRUD via "admin_all" and "auth write"
-- - No policy allows authenticated non-admins to INSERT/UPDATE/DELETE