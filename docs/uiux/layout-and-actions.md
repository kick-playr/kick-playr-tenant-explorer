# Layout and actions

## Less spacing, more clarity

Use one compact horizontal row per item: **setting → status and check → edit**. Align repeated controls into columns. Use subtle separators instead of large cards, empty margins, or repeated explanatory paragraphs.

| Element | Current compact treatment |
| --- | --- |
| Table cells | 9px vertical, 10px horizontal padding |
| Dedicated editor | Focused content area with compact breadcrumbs |
| Related controls | 6–10px gaps |
| Action button | 34px minimum desktop height; 40px on small screens |
| Action icon | 17px, consistent outline style |
| Technical references | Label/value grid in a disclosure |
| Invitation form | Recipient type, email, Send in a wrapping horizontal row |
| Invitation history | Compact list with recipient, state, delivery and actions |

Use responsive wrapping; do not squeeze labels or inputs until they become unreadable. Preserve table semantics and allow horizontal scrolling when needed. Keep visible keyboard focus and adequate touch targets. Density must not depend on smaller, low-contrast text.

## Buttons

Use `ActionButton` for new shared actions. Use the existing Heroicons outline set.

| Action | Icon | Visible text |
| --- | --- | --- |
| Edit | Pencil square | Icon only in a repeated table column |
| Return to setup | Breadcrumb link | Short “Setup” label |
| Check / refresh status | Circular arrows | Icon only beside the affected status |
| Verify all connections | Check badge | Keep the label: scope matters |
| Save progress | Check | Keep the label |
| Send invitation | Paper airplane | Keep the label: sends an email |

Every icon button needs an accessible name, tooltip, hover state, focus ring, and disabled state. Name repeated actions with their item, for example “MongoDB bereitstellen: Prüfen”. Edit actions navigate to a dedicated page; they do not expand the table. Use an accessible breadcrumb navigation with the current page marked by `aria-current="page"`. Do not hide the meaning of destructive actions behind an ambiguous icon.

Primary buttons use the current theme accent and foreground. Secondary buttons use a subtle border. Read colors from theme variables so Green, White, Black, and club branding remain legible.

## Status and checks

| Status | Meaning |
| --- | --- |
| Offen | No completion evidence |
| Manuell erledigt | Operator acknowledgement only |
| Vorhanden | Configuration exists; connection may be unverified |
| Geprüft | Server-confirmed verification |
| Nicht eingerichtet | Required invitation binding is absent |
| Eingeladen | Pending invitation exists |
| Angenommen | Invitation accepted and access not revoked |
| Versand fehlgeschlagen | Pending invitation has failed delivery |
| Nicht verfügbar | Status request failed; retry or inspect configuration |

Place Check beside the status. Technical setup checks currently invoke the shared verification operation; their tooltip says that all technical connections are checked. Invitation Check reloads the invitation list. A refresh must not resend email.

Missing Clerk invitation configuration is a setup state, not an unexpected error. Skip the unavailable request, disable Check/Send, and explain the missing binding inside Edit. For actual failures, retain a short recovery message; do not put a large error card inside the status column. Mail-server acceptance does not prove delivery to the recipient.

## Editing and secrets

Edit opens a dedicated page inside the tenant edit area, replacing only the Setup checklist. Keep the tenant list, tenant header, and management tabs visible. Show a compact breadcrumb: **Tenants → tenant → Setup → setting**. Put the form and its actions first. Move longer instructions, variable templates and references into “Anleitung & technische Details”. Keep only necessary permission and lifecycle restrictions beside disabled controls. Browser Back restores the checklist; breadcrumb navigation and browser Back protect unsaved input.

Secret input is masked by default. MongoDB editing has Show/Hide for the value currently being entered. Never imply that an empty replacement field contains the saved secret. Saving clears the sensitive input. Explorer administrators can use **Show saved value** in the MongoDB and administrative credential editors to retrieve the saved value on demand. **Hide saved value** discards it; closing the editor cancels pending reads. The saved value is read-only and never fills or submits the replacement field automatically. Each Show performs a fresh, uncached request with the observed revision. Server authorization permits Explorer administrators only; Club administrator access is insufficient. Runtime integration credentials and Vault-managed resources retain their separate existing workflows.

Never place credentials, invitation tokens, or form drafts in URLs, history state, logs, or documentation examples.
