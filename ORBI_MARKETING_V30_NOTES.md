# ORBI AI Marketing V23–V30 installation notes

- V17–V22 were not edited. V23–V30 are independent route snapshots.
- V23 adds campaign planning analytics. V24–V30 add a strategy brief library, content draft library, campaign milestones, backup export and optional manual cloud sync for those new items.
- The existing AI draft generator, calendar and campaign management remain inherited from V22.
- **Not a production release.** Versions V24–V30 share a feature set and are development snapshots, not eight independently verified milestones.
- Calendar and campaign planning in each new version use independent browser localStorage keys. Existing V22 browser data is intentionally not imported or overwritten.
- New workspace data uses V30-specific localStorage keys across V24–V30. Optional cloud sync for strategy/content/workflow requires applying `supabase/migrations/20261125_orbi_ai_marketing_workspace.sql` in Supabase. This installer does not apply database migrations.
- Campaigns, campaign assignments and priorities are not included in new workspace cloud sync. Existing calendar cloud behaviour is unchanged.
- Marketing actions remain draft-only. No social publishing, email sending, ad launches, payments or ad spend.
- Further work before real customer launch: proper business/tenant isolation, production auth/access model, automated tests, cross-device persistence for campaigns and priorities, rate limits, UX/accessibility audit, and deployment verification.
