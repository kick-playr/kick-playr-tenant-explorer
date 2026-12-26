# Tenant Explorer UI/UX

The current interface uses compact lists, a tenant setup checklist, and focused editors. **Less spacing, more clarity:** use alignment, short labels, and consistent actions to make each screen easy to scan.

- [Layout and actions](layout-and-actions.md): density, horizontal lists, buttons, statuses, and secrets.
- [Navigation and deep links](navigation.md): routes, browser history, and unsaved edits.

## Current screen map

| Workspace | Navigation | Content |
| --- | --- | --- |
| Platform | Tenant directory | Search, environment/status filters, pagination, create tenant |
| Tenant | Overview | Identity and lifecycle |
| Tenant | Setup | Technical checklist, verification, first administrator invitation |
| Tenant | Audit | Administrative history |
| Tenant | Advanced | Domains, Configuration, Keys, Integrations, Credentials, optional Static secrets, Users |
| My club | Settings | Seasons, Appearance, People, Billing, Trials, Email, All settings |
| My club | Integrations | Configured providers, Bexio tags, Chat rooms |
| My club | Teams | Inventory, season assignments, room setup |
| My club | Static secrets | Available only with a configured Vault |

The email invitation belongs in the Setup table. It has its own live status, Check action, and dedicated edit page. Do not add a separate top-level Invitations tab or a permanently expanded form below the checklist.

## Implementation

- `src/components/ui.tsx`: `ActionButton`, fields, notices, dialogs.
- `src/components/provisioning-checklist.tsx`: setup overview table and edit navigation.
- `src/components/setup-edit-page.tsx`: focused edit pages and tenant/Setup breadcrumbs.
- `src/components/manager-invitations.tsx`: invitation status, check, editor, delivery actions.
- `src/lib/navigation.ts`: URL state and Back/Forward protection.
- `src/app/globals.css`: theme-aware compact layouts.

Update this documentation when navigation or shared interaction patterns change. Describe supported behavior accurately; a documented pattern does not grant API access or enable unavailable adapters.
