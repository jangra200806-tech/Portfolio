
I reviewed your generated Supabase migration.

The migration contains unrelated portfolio table modifications and potentially unsafe RLS policy changes.

Please create a NEW, BLOG-ONLY, SAFE Supabase migration.

IMPORTANT REQUIREMENTS:

1. Do not modify profile, site_settings, skills, projects, gallery_items, education, experience, certificates or contact_messages.

2. Only inspect and modify the existing blog_posts table and blog-related dependencies.

3. Inspect the actual existing database schema before writing SQL.

4. Do not drop existing policies.

5. Do not replace existing authentication or is_admin() functions.

6. Do not create recursive admin RLS policies.

7. Do not modify or delete existing blog records.

8. Resolve the conflict between:
   published DEFAULT true
   status DEFAULT 'draft'

9. Include all missing AI Blog Agent fields:
   - focus_keyword
   - experience_notes
   - target_reader
   - language
   - slug
   - meta_title
   - meta_description
   - excerpt
   - category
   - tags
   - cover_url
   - cover_alt
   - content
   - headings
   - faq
   - facts_to_check
   - facts_checked
   - hide_from_google
   - author
   - publish_at
   - updated_at
   - canonical_url

10. Preserve existing columns and data.

11. Make slug unique without breaking existing records.

12. Ensure drafts are private and only published blogs are publicly readable.

13. Admin CRUD must use existing verified admin authentication.

14. Generate a separate storage setup script for blog-images, with secure upload policies.

15. Generate verification SQL.

DO NOT EXECUTE ANY SQL.

First show me:
- Complete revised SQL migration.
- Storage policies.
- Required admin configuration.
- Explanation of every database change.

Wait for my approval.
