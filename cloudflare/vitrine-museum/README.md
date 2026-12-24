# Vitrine's museum

The server behind vitrine.finelytossed.com: makers' rooms, their works, and the curator's desk.

- Worker `vitrine-museum`, on vitrine.finelytossed.com/api/* and /r/*. The pages themselves are in `vitrine/` and are served by `finelytossed-sites`.
- Words live in the D1 database `vitrine-museum` (tables in `schema.sql`), pictures in the KV namespace `vitrine-museum-pictures`.
- Nothing is public until the curator has hung it at vitrine.finelytossed.com/desk/.
- Secrets, set with `wrangler secret put`: `DESK_HASH` (SHA-256 of the curator's key), `SALT` (any 32 random characters), `TURNSTILE_SECRET` (from the Turnstile widget "Vitrine"). For email alerts, also `RESEND_KEY` and `ALERT_TO`.
- Publish: `npx wrangler@4 deploy` in this folder.
