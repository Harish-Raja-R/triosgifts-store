# Trios Gifts
Use Node 26, npm ci and npm start. Local storefront http://127.0.0.1:3000 and admin /admin.html. Use ADMIN_TOKEN from the private .env file. For another machine generate a new token with openssl rand -hex 32. Never publish .env or the project root as static files.

The server seeds trios.sqlite once from catalog.json. Back up the database and public directory. For production use a persistent Node host with HTTPS, protected admin access, secure environment variables and database backups. HOST, PORT and DB override defaults. Suggested primary domain triosgifts.in with triosgifts.info redirecting to it. DNS is unchanged.

Check names, materials, category assignments, image rights, shipping coverage, data retention and policies before launch. Hero and occasion tiles are AI illustrations. Product photos are from the supplied images. The assistant uses keyword matching. Review enquiries in admin manually. WhatsApp and Instagram conversations are external. No email notifications or active payments. The dormant payment prototype requires further integration, confirmed prices and live verification before use.

For local smoke tests start a second instance with DB=:memory: PORT=3067 node --env-file=.env server.cjs then run node --env-file=.env check.cjs with Chrome installed. Only use this against a disposable test instance.
