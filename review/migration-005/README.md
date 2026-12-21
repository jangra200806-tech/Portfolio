# Migration 005 — Production Review Package

**Status: prepared for review only. Nothing in this package has been applied or executed.**

- No database connection was opened.
- No SQL was executed.
- No production data was modified.
- No tracked application file was edited by this review task.
- No commit, push, deployment, or staging was performed.
- All files under `review/migration-005/` are untracked review artifacts and are not staged.

## Files

| File | Purpose |
|---|---|
| `005_blog_seo_content_upgrade.reviewed.sql` | Revised migration copy with all three `ALTER TABLE` statements inside the existing transaction. **Outside `supabase/migrations/`, so it cannot be auto-applied as a migration.** |
| `01_preflight.sql` | Read-only preflight queries: server version, table/columns, exact slug counts, baseline counts, language/excerpt baseline. |
| `02_backup.sql` | Complete read-only pre-migration backup snapshot plus an optional, commented-out backup-table example. |
| `02b_create_backup_table.sql` | Separate user-approved write step that creates `public.blog_posts_005_backup`, checks for 10 rows, enables RLS and revokes API-role access. |
| `02c_backup_verification.sql` | Read-only verification of the backup table: schema, counts, missing/extra records, duplicates, field-level comparison, integrity and RLS. |
| `03_postflight.sql` | Post-migration verification queries. |
| `04_rollback.sql` | Transactional content rollback plan using the verified backup table. No destructive schema statements. |
| `excerpt-audit.sql` | Read-only excerpt review query; does not change excerpts. |
| `language-fix.patch` | Proposed patch for `api/blog.js`, `admin/blog-agent.js`, and `admin/admin-ai-agent.js`. Not applied. Verified with `git apply --check` and syntax-checked on temporary copies. |
| `migration-005-static-analysis.json` | Machine-readable static analysis of the 10 UPDATE blocks and local backup excerpts. |

## 1. Revised migration copy

**Original file (unchanged):** `supabase/migrations/005_blog_seo_content_upgrade.sql`  
SHA-256: `EB6ACF821A0274BE53E358918D313436C89024783A9FD9F01F0D3B4868C0FD15`

**Revised review copy:** `review/migration-005/005_blog_seo_content_upgrade.reviewed.sql`  
SHA-256: `37350A63291668AFEBBF18F3FEABCBC3C335C7C3715459627AF2B241F4097831`

### Exact changes from the original

1. Moved all three `ALTER TABLE` statements from before `BEGIN;` to immediately after `BEGIN;`, before the 10 `UPDATE` statements.
2. Added review-header comments and an explicit warning that the migration must not be rerun after post-migration content edits.
3. Corrected the header description from “idempotent” to “additive schema; not safely data-idempotent after content edits.”
4. **No SQL statement bodies, values, slugs, JSON, or HTML were changed.** The original file remains byte-for-byte unchanged.

The revised copy has:

- `BEGIN;` at line 11
- 3 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements at lines 17–19
- 10 `UPDATE public.blog_posts SET` statements (first at line 22)
- `COMMIT;` at line 1463
- No `INSERT`, `DELETE`, `DROP`, `TRUNCATE`, `CREATE`, index, constraint, or RLS statements

### PostgreSQL compatibility

- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` is supported on PostgreSQL 9.6+.
- `ADD COLUMN` is transactional in PostgreSQL; inside one `BEGIN/COMMIT` block, a failure rolls back both the new columns and all 10 updates.
- No `ALTER TYPE`, concurrent index, or non-transactional command is used.
- The approved preflight query records the live server version. Confirm the actual server version and migration runner behavior before applying.
- Apply with a runner/session that executes this file as a single transaction. Do not add a second outer transaction wrapper without checking the runner; nested `BEGIN`/`COMMIT` behavior must be reviewed before execution.

### Non-target posts

Every `UPDATE` still has the same single `WHERE slug = '...'` predicate. No other rows are targeted. No `DELETE`, `DROP`, `TRUNCATE`, insert, or publish-state change was added.

## 2. Language mismatch (`en` vs `en-IN`)

### Current behavior

- Existing database rows were previously observed with `language = 'en'`.
- Migration 005 does **not** change `language`.
- `api/blog.js` currently emits `p.language || 'en-IN'`, so `en` rows emit JSON-LD `inLanguage: "en"` while the page and expected SEO policy use `en-IN`.
- Active AI Blog Agent (`admin/blog-agent.js`) writes `en` for English and `hinglish` for Hinglish.
- Legacy/secondary `admin/admin-ai-agent.js` writes raw `en`, `hi`, or `hinglish`.

### Proposed long-term fix — not applied

`language-fix.patch` contains:

1. `api/blog.js`
   - Adds `schemaLanguage(value)` normalization.
   - Maps `en`, `english`, and `en-in` to `en-IN`.
   - Maps `hi`, `hindi`, and `hi-in` to `hi-IN`.
   - Maps `hinglish`, `hi-latn`, and `hi-latn-in` to `hi-Latn`.
   - Preserves other syntactically valid language tags and falls back to `en-IN`.
   - Uses `inLanguage: schemaLanguage(p.language)` so existing `en` rows render correctly without a database rewrite.

2. `admin/blog-agent.js`
   - Writes `en-IN` instead of `en`, and `hi-Latn` instead of `hinglish`, for future inserts.

3. `admin/admin-ai-agent.js`
   - Adds the same normalization helper and applies it in `buildSavePayload` so future saves are canonical.

This is compatible with existing rows and avoids forcing all content into one language. It does not update database language values; changing those is a separate content decision and was not added to the migration.

## 3. Excerpt review

Migration 005 does not overwrite `excerpt`, and no excerpt was changed.

Static check against local `blog-backup.json` (not a live database check):

- All 10 target excerpts are present and unique.
- Lengths range from 83 to 147 characters.
- All are topically related to the rewritten articles, but all differ from the new meta descriptions.
- Simple token overlap with the new content ranges from 31% to 78%; the lowest-overlap excerpts are `what-is-chatgpt-and-how-does-it-actually-work` and `how-to-make-a-website-without-coding`.
- None are empty or obviously broken, but several are generic or written for the older, shorter articles. Editorial review is recommended after migration; no automatic update is proposed.

Use `01_preflight.sql` and `excerpt-audit.sql` against the approved read-only database session to confirm live values before deciding.

## 4. Backup and rollback

- `02_backup.sql` captures every pre-existing field overwritten by the 10 updates plus a full-row `to_jsonb` snapshot.
- The three new columns do not exist before migration, so there are no old values to back up for them. If they unexpectedly exist, `full_pre_migration_row` includes them.
- The backup table creation is prepared as a separate approved write step in `02b_create_backup_table.sql`: it creates only the new backup table, aborts the transaction unless exactly 10 rows are created, enables RLS on the backup table, and revokes access from `anon` and `authenticated`.
- The snapshot in `02_backup.sql` must be saved before running `02b_create_backup_table.sql`.
- `02c_backup_verification.sql` verifies the backup table structure, row counts, missing/extra records, duplicates, field-level equality, full-row snapshots, required fields and RLS/API grants. It is read-only.
- `04_rollback.sql` restores the 15 pre-existing overwritten fields from `public.blog_posts_005_backup` inside one transaction.
- It intentionally does not drop the three additive columns. Keep them unless a separate destructive-schema change is approved.
- Do not rerun migration 005 to roll back. After a successful commit, restore from backup/PITR or the verified backup table while content edits are frozen.

## 5. Required approval gates before any execution

1. Review and approve the revised migration copy.
2. Approve the PostgreSQL version/runner compatibility check and all read-only preflight queries.
3. Create and verify the backup (or approve PITR).
4. Confirm all 10 target slugs return exactly one row each.
5. Decide whether the language patch and excerpt review happen before or after migration.
6. Apply the revised migration once, only with explicit approval.
7. Run postflight verification and confirm row counts and all 10 rows are `OK`.
8. If any check fails, stop and use the rollback plan; do not rerun the migration.

**Current recommendation: review only. Wait for explicit approval before any database operation, code application, deployment, commit, or push.**
