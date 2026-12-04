-- Inspect existing blog_posts table schema
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'blog_posts'
ORDER BY ordinal_position;

-- Inspect existing RLS policies on blog_posts
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'blog_posts';

-- Check if is_admin() function exists
SELECT proname, prosrc FROM pg_proc WHERE proname = 'is_admin';

-- Check existing indexes on blog_posts
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'blog_posts';

-- Check if blog_posts table exists and row count
SELECT COUNT(*) as total_posts FROM blog_posts;
SELECT published, status, COUNT(*) as count FROM blog_posts GROUP BY published, status;
