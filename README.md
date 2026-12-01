# Rental Checklist (web app)

Plain HTML, CSS and JavaScript. No build step: the files in this folder are the whole website.

| File | What it is |
|---|---|
| `index.html` + `app.js` | Landlord dashboard (sign in, properties, tenants, approvals) |
| `tenant.html` + `tenant.js` | Tenant page, opened from the personal link `tenant.html#t=<token>` |
| `i18n.js` | All English and Bahasa Malaysia text. Change wording here. |
| `api.js` | Talks to Supabase (and holds the demo sample data) |
| `config.js` | Supabase project URL and publishable key (safe to publish) |
| `style.css` | Colours and layout |

Try it without an account: open `index.html?demo=1` (any email and password works) or `tenant.html?demo=1`.

## Publish on GitHub Pages

1. Put these files at the root of a GitHub repository (e.g. `rental-checklist`).
2. Repository **Settings → Pages → Build and deployment → Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The site appears at `https://<github-user>.github.io/rental-checklist/`.

## Supabase settings (one time)

In the Supabase dashboard for project `kfedoxvrqkajrjowaplb`:
**Authentication → URL Configuration**: set **Site URL** to the GitHub Pages address above and add it under **Redirect URLs**. This makes the "confirm your email" link return to the app.

## Tenant links

Each tenant has a secret link. "Send link by WhatsApp" opens WhatsApp with the link filled in. "New link" (in Edit tenant) makes the old link stop working.
