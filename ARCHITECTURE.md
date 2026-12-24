# shortlist-mern

## How it works

The React client sends same-origin requests to /api/jobs. Express in backend/ serves dist/ and owns MongoDB writes. Both layers import shared/stages.mjs. Run npm start at the root. A static host needs an /api proxy. Set MONGODB_URI in the server environment for production. This demo has no per-user access control.

Start with [frontend/api.js](frontend/api.js).

## Build and verify

Use Node 24. Run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run build
```

The web output is in `dist/`. Run npm test with a disposable MongoDB binary. Keep personal data out of public demos.

The root amplify.yml builds the web client only. It does not create a backend, a database or a proxy. Keep local .env files out of Git.
