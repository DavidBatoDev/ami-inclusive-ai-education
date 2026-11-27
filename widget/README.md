# Ami website widget

One self-contained script (`dist/ami.js`, IIFE, no external requests except the Ami API) that adds
the Ami assistant to any website. It speaks the public widget protocol served by the `widget`
Supabase Edge Function (`/api/public/v1/deployments/{public_id}/...`).

Build from the repo root: `npm run build:widget` (typecheck: `npx tsc --noEmit -p widget/tsconfig.json`).

## Install

```html
<script src="{FUNCTIONS_URL}/widget/ami.js" data-agent="{public_id}" data-ami-api="{FUNCTIONS_URL}/widget" defer></script>
```

## Attributes

| Attribute | Required | Meaning |
| --- | --- | --- |
| `data-agent` | yes | The deployment's public id. |
| `data-ami-api` | recommended | API base URL. Without it, the script's own origin is used (wrong for Supabase, which serves under `/functions/v1`). |
| `data-user-id` + `data-user-hash` | no | Signed visitor, known at page load. `data-user-hash` is lowercase hex HMAC-SHA256(site secret, user id), computed on your server. |

Page authors can hide a subtree from the assistant with `data-ami-ignore`.

## Signed users in single-page apps

```js
window.Ami.identify({ userId: "u_123", userHash: "<64-char hex HMAC>" }); // restarts as that user
window.Ami.reset(); // back to an anonymous visitor
```
