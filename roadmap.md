# Phases 0 to 11: current checkpoint

## Active request: Security batch A
- [ ] Restrict identity-bearing child reads to owners or accepted users and remove project paid_depth
- [ ] Delete unused SDG table and regenerate types
- [ ] Replace public project slugs with random references across projections, screens, jobs, MCP and PDFs
- [ ] Verify role-based database reads, routing, existing tests and hygiene


## Active request: remove unused SDG data
- [x] Confirm the live table contains 21 rows and two policies
- [x] Check Sustainability and the project sidebar: neither renders an SDG section; no app fetch or write path remains
- [x] Remove the unused SDG property from the project detail type
- [ ] Drop sdg_alignment and its policies, then regenerate the database types: blocked by Execute backward incompatible database migrations set to Never allow

The explicit DROP TABLE request was rejected before application. The table, its rows and policies remain live, so the direct-read leak is not resolved. Change Settings > Agent permissions > Execute backward incompatible database migrations to Ask each time or Always allow before retrying. Generated database types remain accurate to the existing table and cannot be removed manually.

## Active request: MCP disclosure parity
- [x] Resolve all five tools' callers against verified user records
- [x] Use shared qualification and acceptance checks with teaser-first projections
- [x] Test each tool for unqualified, qualified/unaccepted and accepted callers
- [x] Extract the MCP manifest and run disclosure regressions and hygiene

All five handlers passed caller-state tests, including anonymous and unresolvable callers. Manifest generation is confirmed, not hosted deployment; republish is required. No database objects or access decisions changed.

## Active request: app-wide disclosure sweep
- [x] Read project disclosure consumers across screens, jobs, exports and database functions
- [x] Fix sibling app-code disclosure violations without changing settled records or permissions
- [x] Run focused regressions and report read-only versus executed verification
- [ ] Close unused SDG direct-read policy gap by deleting the table: user requested deletion; blocked by backward-incompatible migration permission
- [ ] Protect historical news associations through the direct API: requires permission/API changes or authorized data remediation

Sweep results: `.lovable/reviews/disclosure-flow-sweep.md`. 77 focused tests and hygiene passed; signed-in empty Investing dashboard requested no raw project rows and had no runtime errors. Populated dashboard, qualified non-owner PDF download and real three-state OAuth calls remain unverified. No historical records or permissions changed.

## Active request: retired paid-gate cleanup
- [x] Verify subscription and sdg_alignment both still exist, and both disclosure consent fields still use their old names
- [x] Search src for requested terms; identify generated retired-schema references, disclosure fields, auth listener handles, decorative stripe names and legitimate energy/financing terminology
- [ ] Drop subscription and sdg_alignment: blocked by backward-incompatible migration permission
- [ ] Rename disclosure consent fields and update all database/application references together: blocked by the same permission; no partial rename applied
- [ ] Complete source cleanup and regenerate database types after schema cleanup; literal term removal is not yet complete

The requested migration was rejected before application. Production, application code and migration history remain unchanged. Enable Execute backward incompatible database migrations in Settings > Agent permissions as Ask each time or Always allow before retrying the requested drops and renames. Do not substitute additive columns for the requested record-preserving renames.

## Active priority: migration replay reconciliation
- [x] Confirm all three unlisted files have live objects and exact production checksum matches
- [x] Confirm all 40 registered migration checksums match production and identify the three duplicate prefixes
- [x] Extend source coverage to 55 live tables, 66 functions, 118 policies and 50 direct database-reference files; identify 14 tables without an explicit registered baseline
- [ ] Reconcile journal and unique numbering: blocked because main-history inspection reports invalid bookkeeping and offers no supported repair plan
- [ ] Rebuild an empty isolated database and obtain an empty table/policy diff: blocked by history repair and unavailable supported Cloud scratch target

Further phase work is paused. Detailed audit: `.lovable/reviews/migration-rebuild-audit.md`. No migration files, journal entries or production objects were changed during this audit.
App-wide source inventory: `.lovable/reviews/migration-replay-source-sweep.md`. Source coverage is not a scratch/live diff or full journey verification.

## Active request: Phase 5 amendment A
- [x] Enforce qualification on portfolio records, refresh it after profile/mandate saves and present qualified exact figures
- [x] Use the database projection for submission preview and independent accepted identity reads; rollback checks confirm hidden identity and optional figure banding
- [x] Add qualification-protected generated teaser and summary preparation/download controls; fix font rendering and inspect all three PDF pages
- [x] Remove remaining payment marketing wording; the retired billing table is inaccessible and unused
- [ ] Exercise qualified non-owner PDF preparation and download through the UI: no authorized qualified test session has been provided
- [ ] Full Phase 5 summary enrichment: sourced country/benchmark catalogues and calculated information remain unfinished, not invented

Latest direction: no subscription charge, pricing page or billing. Qualification replaces paid access. Identity and data-room approval remain separate developer decisions.

- [x] Qualification gate: investor role, organisation, confirmed non-personal email domain, completed mandate; database enforcement and one application check in access.ts
- [x] Replace new paid-access wording and portfolio exact-figure entitlement; link locked views to Investing settings
- [x] Developer preview consent and default-off band-until-acceptance switch
- [x] De-identified projection and document index omit names and original file labels; arbitrary preview metadata removed
- [x] Equity-like preference sets; debt-only legacy preferences retained as separate financing capabilities
- [x] Source hygiene and 104 focused tests; signed-in owner detail, portfolio qualification lock, mandate destination and mobile checks
- [ ] Qualification positive-flow verification: no qualified non-owner test session has been exercised
- [ ] Phase 1: remaining scalar absence/provenance and calculation-source coverage
- [ ] Phase 2: complete all lifecycle publication/promotion and legacy-row preservation verification
- [ ] Phase 3: finish identity-only view independent of qualification and verify private Q&A end to end
- [ ] Phase 4: complete qualified-only filters and exports
- [ ] Phase 5: qualified PDF download end-to-end check, sourced country/benchmark catalogues, full calculated information layer
- [ ] Phase 6: work queue implemented; full real-data journey verification outstanding
- [ ] Phase 7: funding detail/contact/review implemented; full request approval verification outstanding
- [ ] Phase 8: consented advisor profiles/contact pathway implemented; actual advisor consent data required
- [ ] Phase 9: scoped news and source-health page implemented; full feed verification outstanding
- [ ] Phase 10: portfolio aggregates/chart cleanup implemented; sequential interest flow outstanding
- [ ] Phase 11: four dashboard views remain unfinished; InvestorDashboard still requires teaser-first read cleanup
- [x] Align external agent tools with qualified de-identified information

Stop point: Phase 5 amendment implementation and generated-PDF foundation, with parallel partial implementations through Phase 10. This does not complete full Phase 5 or the uploaded document. Qualified disclosure, hidden identity, banding and portfolio restrictions passed rollback checks; signed-in mandate navigation and mobile layout passed browser checks. PDF row privacy tests and all three rendered pages passed inspection after correcting blank-font rendering and duplicate summary rows. Qualified PDF download through the UI and full country/benchmark/calculation enrichment remain unfinished. No billing or prices were built. The unused subscription table introduced earlier is inaccessible and explicitly deprecated, not used for entitlement; destructive removal is prohibited by the platform's additive schema rules. Earlier migration-history reconciliation remains unresolved below.

# Profile settings
- [x] Account menu and first-name/avatar display
- [x] Profile schema, backfill, and avatar storage access
- [x] Settings forms, independent saves, account details and unsaved warnings
- [x] Signed-in save/read verification, validation tests and responsive checks
- [ ] Public avatars: blocked by workspace public-bucket policy; private owner-visible fallback
- [ ] Legal document links: existing legal pages are missing; show acceptance history and support link instead
- [ ] Account-deletion cleanup: platform policy prohibits auth.users reference or deletion trigger for user_profile

# Access charges
- [x] No billing, pricing or paid-access integration is permitted; transaction fee logic is unchanged

# Gate workflow
- [x] Oldest-first decision queue and sticky actions
- [x] Investor replies, shared SLA and bilateral lapse notifications
- [x] Remove auto-accept reads and controls
- [x] Compatible mandate profile, once-only onboarding and editable prefill
- [x] Informational fit before submission and truthful workspace overview
- [x] Versioned agreement evidence, electronic consents and required qualification
- [ ] Full signed submission and developer decision verification: requires authorized test signatories on both sides
- [x] Verify onboarding, fit, signing safeguards, settings and rule tests

# Frontend hygiene
- [x] Semantic token sweep and enforced colour/dash checks
- [x] Null-safe financial, transaction and blank-project sections
- [x] Light-only Sonner and removal of legacy toasts
- [x] Current sidebar primitive, mobile drawer and per-user persistence
- [x] Accessible validated expression-of-interest form and dialog navigation
- [x] Labelled opportunity filters, sorting, clear actions and loading skeletons
- [x] Truthful dashboard metrics and single project interest action
- [x] Consistent workspace width and accessible wizard fields
- [x] Regression tests, signed-in desktop/mobile checks and commit

# Disclosure fixes
- [x] Gate investor-grade queries and locked DOM/hero figures
- [x] Read teaser-only data for unapproved detail/listing viewers and update card metrics
- [x] Restrict MCP output, redirect public project detail, and update robots
- [x] Verify disclosure behavior, tests, and compilation without database changes

# Figure corrections
- [x] Remove fabricated public figures and use real teasers
- [x] Gate case-labelled bundle returns and remove legacy KPI
- [x] Replace invented structure, compliance and chart data
- [x] Correct fee wording and design-load ladder
- [x] Test and verify without database changes

# Funnel cleanup
- [x] Consolidate legacy signup and marketing routes with preserved destinations
- [x] Add legal placeholders and password recovery pages
- [x] Canonical links, locked account CTA and public skip link
- [x] Remove unused landing, portfolio and demo code
- [x] Verify navigation, recovery validation and mobile signup access

# Independent review corrections
- [x] Validate semantic tokens and workspace utilities
- [x] Remove invented public examples and legacy project dataset
- [x] Restore bilateral lapse notices and escalation
- [x] Correct signature disclosure and granted bundle figures
- [x] Fix numeric funding, metadata and case-only return entry
- [x] Refresh types, run regression tests and verify preview

# Incomplete migration history

A rebuild from `drizzle/migrations/` alone will not reproduce the current database. Migration 0019 is missing. Out-of-band objects without migration definitions include `private.lock_access_request_evidence`, `private.block_logged_introduction_delete`, `private.can_read_project_object`, `public.record_legal_acceptance`, `public.access_event` and `private.log_access_event`.

The access gate, data room fix, `project_teaser` view and signature evidence are archived in `drizzle/manual/0023_disclosure_gate_and_signature_evidence.sql`. This archive is not registered in the journal and must be applied by hand after a rebuild.

Migration-history inspection also reports files 0020 to 0022 as unlisted and database bookkeeping as invalid, with no automatic repair available. A human must reconcile this history before anyone relies on a from-scratch rebuild.

- [ ] Append the supplied auto-accept removal statement and correct the archive header: blocked by file protection covering `drizzle/manual/` as well as `drizzle/migrations/`.

# Batch 8 public design audit
- [x] Contrast, public focus, button consistency and heading scale
- [x] Home alignment, listing states and verbatim fee line
- [x] Signup destinations, public wording and evidence disclosure
- [x] Verify IRR and numeric-money leftovers, hygiene and browser checks

# Batch 9 public re-audit
- [x] Preserve home button variant colors and darken primary tokens
- [x] Correct account links, checkbox naming and signup panel contrast
- [x] Fit the signup action into the initial mobile screen
- [x] Unify public secondary buttons and cap mobile stat type
- [x] Measure browser contrast, check all home buttons and run hygiene

# Batch 10 layout re-audit
- [x] Reserve two computed title lines in shared project cards
- [x] Use solid primary for the translucent public step badge
- [x] Verify public and signed-in cards at 320, 375 and 1440 widths and run hygiene

# Batch 12 account error handling
- [x] Inline signup and sign-in errors, retry-state cleanup and edit-to-clear behavior
- [x] Keep password recovery alerts readable and use shared error classification
- [x] Reproduce real rejected-email response, verify mobile action visibility and run tests and hygiene

# Batch 14 developer gate findings
- [x] Anonymize investor notices before acceptance and clarify data room approval
- [x] Omit absent review values and distinguish gated data from absent data
- [x] Move mandate review to Express interest only
- [x] Verify notices in rolled-back transactions, owner workspace in browser, simulated locked tabs, tests and hygiene

## Project record port (28 Dec)
- [x] Compare each record tab against the uploaded prototype screenshots (proto-record-*.png) and adjust layout.
- [ ] Overview and Portfolio screenshots (proto-overview.png, proto-portfolio-*.png) were also uploaded: confirm with the user whether those pages should be adjusted too.
