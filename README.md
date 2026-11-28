# maryannbuonaspina.com

The memorial site for Maryann Buonaspina (1959–2026), hosted on Cloudflare Pages.

- `public/` — the site (built from the Claude artifact copy by `build.py`; do not edit by hand).
- `functions/` — the small API: published memories and Masses, the submission form, and the family desk.
- `schema.sql` — the D1 database table.

Visitors' submissions are checked by Cloudflare Turnstile and held for the family unless they pass every check.
Everything under `/desk` is behind Cloudflare Access (one-time code by email) and the API checks the Access token again.
Wake memory cards, gift details and card scans are not stored here.
