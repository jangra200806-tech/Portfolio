Review my existing Supabase blog_posts RLS policies.

Current policies:
1. auth write — ALL — authenticated — USING(true) WITH CHECK(true)
2. public read — SELECT — anon, authenticated — published=true
3. admin_all — ALL — authenticated — is_admin()
4. public_read — SELECT — anon, authenticated — published=true

Fix the security issues carefully:

1. Change auth write so only public.is_admin() users can insert, update and delete blog posts.
2. Update both existing public read policies to require published=true AND status='published' after the status column exists.
3. Avoid unnecessary duplicate policies.
4. Preserve admin access through is_admin().
5. Do not delete existing blog data.
6. Do not modify unrelated tables.
7. Prefer ALTER POLICY over DROP POLICY wherever possible.
8. Provide a safe, ordered SQL migration with explanations.

Do not execute anything. Show me the complete SQL for review first.