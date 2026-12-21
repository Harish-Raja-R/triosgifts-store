# Trios Gifts

Cloudflare Workers serves public/ and the API in worker.mjs. D1 holds products and enquiry records. R2 holds new photo uploads. The SQL migration contains only the initial catalogue. The static photos are in public/. The site accepts quote requests, not payments. Instagram uses a copied message and WhatsApp uses a prefilled chat. The assistant uses keyword matching.

## Local development

Use Node 26 and npm ci. Set ADMIN_TOKEN in an untracked .env file. Generate a new token with openssl rand -hex 32 for a new environment.

    npx wrangler d1 migrations apply DB --local
    npx wrangler dev --local --port 3067

Run node --env-file=.env check.cjs with Chrome installed against a disposable local instance only. This creates test records. The independent Express version remains available via npm start on port 3000. Its local trios.sqlite data does not sync to D1.

## First Cloudflare deployment

Sign in with npx wrangler login. Use the client's account and the Workers Free plan. Confirm R2 is enabled and check its billing terms. Create D1 database triosgifts-store and R2 bucket triosgifts-photos once. Replace the zero database_id in wrangler.jsonc with the actual D1 ID. Do not commit secrets.

    npx wrangler d1 migrations apply DB --remote
    npx wrangler deploy --dry-run
    npx wrangler deploy
    npx wrangler secret put ADMIN_TOKEN

Admin access fails closed until the secret exists. Verify the workers.dev site and /admin.html before routing production domains. Use triosgifts.com as primary and configure HTTPS redirects from the other domains preserving paths and query strings. Keep mail DNS records. Configure backups and review product claims, privacy and shipping terms before launch. Use Cloudflare Workers Builds with the private GitHub repository for continuous deployment once resources and credentials are set up.
