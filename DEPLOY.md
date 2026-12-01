# CivicLens frontend production deploy

`civiclens.webstrail.com` must serve the **Vite production build** (`dist/`), not `npm run dev`.

Running Vite in development on the public host doubles React effects (StrictMode), serves hundreds of source modules, and sets `PROD=false` so the API client uses relative `/api` instead of the production API origin.

## One-time server layout

Suggested paths on the Ubuntu host:

```text
/home/ubuntu/projects/civiclens/civiclens_fe/   # this repo (git pull)
/home/ubuntu/projects/civiclens/civiclens_be/   # API repo
```

API process should listen on `127.0.0.1:5000` (or another local port) behind nginx.

## Frontend build + serve

On the server (or in CI):

```bash
cd /home/ubuntu/projects/civiclens/civiclens_fe
git pull
npm ci
# Optional override; build already defaults API origin in production:
# export VITE_API_ORIGIN=https://api-civiclens.webstrail.com
npm run build
```

That writes static files to `dist/`.

**Stop any Vite/dev process** that is bound for this site:

```bash
# examples — adjust to how the host is managed
pm2 list
pm2 stop civiclens-fe   # if a Vite/dev app exists under this name
# or: systemctl stop civiclens-fe
# or kill the `vite` / `node ... vite` process serving :3000
```

Do **not** keep `npm run dev` or `vite --host` running for production.

## nginx — frontend (`civiclens.webstrail.com`)

Serve `dist/` as the document root. Proxy `/api` and `/uploads` to the API so same-origin and absolute API both work.

```nginx
server {
  listen 443 ssl http2;
  server_name civiclens.webstrail.com;

  # ssl_certificate ...;
  # ssl_certificate_key ...;

  root /home/ubuntu/projects/civiclens/civiclens_fe/dist;
  index index.html;

  # SPA fallback
  location / {
    try_files $uri $uri/ /index.html;
  }

  # Cache hashed assets
  location /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
  }

  # Same-origin API proxy (optional but useful)
  location /api/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /uploads/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

Reload nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

## nginx — API host (`api-civiclens.webstrail.com`)

```nginx
server {
  listen 443 ssl http2;
  server_name api-civiclens.webstrail.com;

  # ssl_certificate ...;
  # ssl_certificate_key ...;

  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

API `.env` should include:

```env
CLIENT_URL=https://civiclens.webstrail.com
```

CORS already allows that origin when `CLIENT_URL` is set.

## Verify after deploy

1. Open `https://civiclens.webstrail.com/` and view source.
   - Expect `/assets/index-….js` (hashed build).
   - Must **not** see `/@vite/client` or `/src/main.jsx`.
2. DevTools → Network:
   - Home should call `/api/features`, `/api/issues`, `/api/issues/meta/categories` once each (plus `/auth/me` / notifications if logged in).
   - Categories should return in well under 1s after the API batching fix is deployed.
3. Confirm API health: `https://api-civiclens.webstrail.com/api/health`.

## Deploy API (batching fix)

```bash
cd /home/ubuntu/projects/civiclens/civiclens_be
git pull
# install if package.json changed
npm ci
pm2 restart civiclens-be   # or systemctl restart …
```

## Quick checklist

- [ ] `npm run build` produced a fresh `dist/`
- [ ] nginx `root` points at `…/civiclens_fe/dist`
- [ ] No `vite` / `npm run dev` process for the public site
- [ ] API restarted with taxonomy batching changes
- [ ] HTML source has no `/@vite/client`
