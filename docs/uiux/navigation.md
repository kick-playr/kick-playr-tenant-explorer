# Navigation and deep links

The query string identifies pages and sections. UI state reads the URL, so opening a link, refreshing, and browser Back/Forward restore the selected view. Use `navigateQuery` and `useQueryState` from `src/lib/navigation.ts`; preserve unrelated query parameters and existing Next.js history state.

## Platform links

| Destination | Example |
| --- | --- |
| Directory | `/` |
| Filtered directory | `/?filterEnvironment=development&status=provisioning&page=1` |
| Search | `/?search=demo` |
| Create tenant | `/?dialog=create-tenant` |
| Tenant overview | `/?tenant=demo&environment=development&tab=Overview` |
| Setup | `/?tenant=demo&environment=development&tab=Setup` |
| MongoDB editor | `/?tenant=demo&environment=development&tab=Setup&setup=mongodb` |
| Invitation editor | `/?tenant=demo&environment=development&tab=Setup&setup=invitation` |
| Audit | `/?tenant=demo&environment=development&tab=Audit` |
| Advanced domains | `/?tenant=demo&environment=development&tab=Domains` |

Other advanced `tab` values: `Configuration`, `Keys`, `Integrations`, `Credentials`, `Static secrets`, `Users`. `Advanced` is a grouping label; link to its actual subsection. Static secrets require the configured Vault.

Setup editor IDs follow server checklist IDs: `clerk`, `claims`, `mongodb`, `keys`, `custody`, `email`. `invitation` opens the invitation row. Each setup editor is a dedicated page view, addressed by the existing `setup` query parameter. The checklist is absent while editing. A breadcrumb links Tenants, the tenant overview, Setup and the current setting. Browser Back returns to the checklist; Forward reopens the editor. Edit pages render within the tenant detail area. The tenant list, filters, tenant header and management tabs remain visible.

A tenant deep link loads details directly, even when its directory row is not on the current page. The API still controls access. Unavailable tenants show the normal request error; query parameters never grant permissions.

## Club links

Include `view=club`, `club`, and `environment` in shared club links.

| Destination | Example |
| --- | --- |
| Club settings | `/?view=club&club=demo&environment=development&section=settings` |
| Settings subsection | `/?view=club&club=demo&environment=development&section=settings&settings=appearance` |
| Integrations | `/?view=club&club=demo&environment=development&section=integrations` |
| Provider subsection | `/?view=club&club=demo&environment=development&section=integrations&integration=bexio` |
| Teams | `/?view=club&club=demo&environment=development&section=teams` |
| Static secrets | `/?view=club&club=demo&environment=development&section=static-secrets` |

Settings IDs: `seasons`, `appearance`, `people`, `billing`, `trials`, `email`, `all`. Integration IDs are registered in `src/components/integration-sections/registry.ts`; only available sections render. Existing server-side club access validation remains in place.

## History and drafts

User navigation adds history entries. Replace an entry only for corrective updates such as removing a deleted tenant. Invalid tabs fall back to a supported section. Do not write navigation changes from a render function.

Back/Forward is guarded while the workspace is saving. When workspace edits are dirty, ask whether to discard; cancelling restores the prior history position and preserves the draft. Keep the existing guards on tab and tenant buttons. Browser unload protection remains enabled for dirty platform edits.

The URL contains navigation state only. It does not restore unsubmitted forms, revealed secrets, or mutation results. Setup editors report input changes and in-flight mutations to the workspace. Breadcrumb navigation also asks before discarding unsaved input. Other editors that maintain their own draft must report dirty and busy state to the workspace before they gain additional navigation controls. Dialogs for credential/user/integration mutations and temporary team actions remain local UI state, not independently addressable pages.

## Verification

`test/navigation.test.tsx` covers direct tenant links, valid/invalid tabs, query preservation, Back/Forward, and cancelled traversal with a dirty draft. Invitation tests cover the compact row, refresh, and unavailable configuration. Manually verify copied links and browser Back on the running watch-mode application; do not start another development server.
