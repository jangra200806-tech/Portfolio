BEGIN;

-- ============================================================================
-- CONSOLIDATED RLS MIGRATION FOR public.blog_posts (FINAL)
-- Run AFTER 002_blog_only_migration.sql completes (status column exists)
-- Atomic: all changes commit together or roll back on error
-- ============================================================================

-- ============================================================================
-- 1. FIX EXISTING INSECURE "auth write" POLICY → ADMIN ONLY
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'blog_posts'
      AND policyname = 'auth write'
  ) THEN
    ALTER POLICY "auth write" ON public.blog_posts
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ============================================================================
-- 2. FIX EXISTING "public read" POLICY → REQUIRE status='published'
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'blog_posts'
      AND policyname = 'public read'
  ) THEN
    ALTER POLICY "public read" ON public.blog_posts
      TO anon, authenticated
      USING (published = true AND status = 'published');
  END IF;
END $$;

-- ============================================================================
-- 3. DROP DUPLICATE "public_read" POLICY
-- ============================================================================
DROP POLICY IF EXISTS "public_read" ON public.blog_posts;

-- ============================================================================
-- 4. ENSURE CANONICAL "Public read published blogs" POLICY IS CORRECT
-- ============================================================================
DO $$
BEGIN
  DROP POLICY IF EXISTS "Public read published blogs" ON public.blog_posts;

  CREATE POLICY "Public read published blogs" ON public.blog_posts
    FOR SELECT
    TO anon, authenticated
    USING (published = true AND status = 'published');
END $$;

-- ============================================================================
-- 5. ENSURE CANONICAL "Admin full access blog_posts" POLICY IS CORRECT
-- ============================================================================
DO $$
BEGIN
  DROP POLICY IF EXISTS "Admin full access blog_posts" ON public.blog_posts;

  CREATE POLICY "Admin full access blog_posts" ON public.blog_posts
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());
END $$;

-- ============================================================================
-- 6. CLEAN UP LEGACY POLICIES (now redundant)
-- ============================================================================
DROP POLICY IF EXISTS "admin_all" ON public.blog_posts;
DROP POLICY IF EXISTS "auth write" ON public.blog_posts;
DROP POLICY IF EXISTS "public read" ON public.blog_posts;

-- ============================================================================
-- 7. ENABLE RLS (idempotent)
-- ============================================================================
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 8. FINAL VERIFICATION QUERIES (run manually after COMMIT)
-- ============================================================================
-- 8a. List all policies on blog_posts
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'blog_posts'
-- ORDER BY policyname;

-- 8b. Verify exactly TWO policies exist
-- SELECT count(*) as policy_count
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'blog_posts';

-- 8c. Verify no policy allows non-admin INSERT/UPDATE/DELETE
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename = 'blog_posts'
--   AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
--   AND (with_check IS NULL OR with_check NOT ILIKE '%is_admin%')
--   AND policyname != 'Admin full access blog_posts';

-- 8d. Verify RLS is enabled
-- SELECT relname, relrowsecurity
-- FROM pg_class
-- WHERE relname = 'blog_posts';

COMMIT;

-- ============================================================================
-- EXPECTED FINAL STATE (EXACTLY 2 POLICIES):
-- ============================================================================
-- 1. "Admin full access blog_posts"
--    - cmd: ALL
--    - roles: {authenticated}
--    - qual: public.is_admin()
--    - with_check: public.is_admin()
--
-- 2. "Public read published blogs"
--    - cmd: SELECT
--    - roles: {anon,authenticated}
--    - qual: published = true AND status = 'published'
--    - with_check: (null)
--
-- RLS: ENABLED on public.blog_posts
--
-- SECURITY MODEL:
-- - Anonymous users: SELECT only where published=true AND status='published'
-- - Authenticated non-admins: Same as anonymous (NO write access)
-- - Admins (is_admin()=true): Full CRUD (SELECT, INSERT, UPDATE, DELETE)
-- - No policy allows authenticated non-admins to INSERT/UPDATE/DELETE
-- - Exactly 2 policies, no duplicates
-- - All public visibility requires published=true AND status='published'
--
-- DATA PRESERVATION:
-- - No DROP TABLE, no TRUNCATE, no DELETE on blog_posts
-- - No modifications to unrelated tables
-- - Only RLS policy DDL operations
-- - All existing blog data preserved