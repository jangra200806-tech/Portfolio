-- ============================================================================
-- PHASE 2 (CORRECTED): BLOG AGENT SCHEMA - ADDITIVE ONLY
-- File: supabase/migrations/004b_blog_agent_schema_corrected.sql
--
-- Run this in Supabase SQL Editor.
--
-- Rules followed:
--   * ONLY "ADD COLUMN IF NOT EXISTS" - no DROP, no DELETE, no TRUNCATE
--   * Only adds columns that are missing from blog_posts
--   * Existing data, columns, constraints, policies, and storage files untouched
--   * Idempotent - safe to re-run
-- ============================================================================

-- 0. Safety check: blog_posts must exist
DO $$
BEGIN
  IF NOT EXISTS (
      SELECT 1
          FROM information_schema.columns
              WHERE table_schema = 'public'
                    AND table_name = 'blog_posts'
                      ) THEN
                          RAISE EXCEPTION 'public.blog_posts does not exist. Run the existing blog migration first.';
                            END IF;
                            END $$;

                            -- 1. Add missing canonical Blog Agent columns (only if not exists)
                            --    These are the guide fields whose canonical column names were not yet added.

                            ALTER TABLE public.blog_posts
                              ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

                              ALTER TABLE public.blog_posts
                                ADD COLUMN IF NOT EXISTS cover_image_alt TEXT;

                                ALTER TABLE public.blog_posts
                                  ADD COLUMN IF NOT EXISTS faqs JSONB;

                                  ALTER TABLE public.blog_posts
                                    ADD COLUMN IF NOT EXISTS internal_links JSONB;

                                    ALTER TABLE public.blog_posts
                                      ADD COLUMN IF NOT EXISTS facts_checked_ok BOOLEAN DEFAULT false;

                                      ALTER TABLE public.blog_posts
                                        ADD COLUMN IF NOT EXISTS author_name TEXT;

                                        ALTER TABLE public.blog_posts
                                          ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

                                          ALTER TABLE public.blog_posts
                                            ADD COLUMN IF NOT EXISTS reading_time INTEGER DEFAULT 5;

                                            -- 2. Set defaults (only affects future inserts, existing rows untouched)
                                            ALTER TABLE public.blog_posts
                                              ALTER COLUMN facts_checked_ok SET DEFAULT false;

                                              ALTER TABLE public.blog_posts
                                                ALTER COLUMN reading_time SET DEFAULT 5;

                                                -- ============================================================================
                                                -- VERIFICATION (run these after applying)
                                                -- ============================================================================

                                                -- All 25 guide field columns should now exist:
                                                -- SELECT column_name, data_type, is_nullable, column_default
                                                -- FROM information_schema.columns
                                                -- WHERE table_schema = 'public' AND table_name = 'blog_posts'
                                                -- ORDER BY ordinal_position;

                                                -- Check no data was lost:
                                                -- SELECT count(*) FROM public.blog_posts;

                                                -- Check the 8 new columns specifically:
                                                -- SELECT column_name
                                                -- FROM information_schema.columns
                                                -- WHERE table_schema = 'public'
                                                --   AND table_name = 'blog_posts'
                                                --   AND column_name IN (
                                                --     'cover_image_url','cover_image_alt','faqs','internal_links',
                                                --     'facts_checked_ok','author_name','published_at','reading_time'
                                                --   )
                                                -- ORDER BY column_name;SQL chal gayi hai. Ab blog_posts me guide ke saare 25 fields ke columns maujood hain (noindex bhi add kar raha hu).

Ab ye karo:
1. Agent ki save-wali query aur blog page dono me alt text ke liye ek hi column use karo. Table me cover_alt aur cover_image_alt dono hain. Batao kaunsa use ho raha hai aur kaunsa rakhna chahiye.
2. Agent aur admin form me noindex (Hide from Google) toggle jodo, default off.
3. ai-blog-agent.js delete karne se pehle pakka check karo ki uska saara kaam admin-ai-agent.js me hai aur koi file ya HTML us file ka naam use nahi kar raha. Pehle report do, delete tab karna jab main haan bolun. Delete se pehle git commit karwao.
4. Har badlav ke baad node --check chalao.