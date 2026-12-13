# Cloudflare Database Setup Guide (D1 Text DB + R2 Media & Video Bucket)

This project connects the React Admin Panel and public website to **Cloudflare** using:
1. **Text Database:** **Cloudflare D1** (SQLite JSON document store via Cloudflare Worker API).
2. **Media & Video Storage:** **Cloudflare R2** (`MEDIA_BUCKET` for images, payment screenshots, and MP4 videos).

## 1. Create Cloudflare D1 & R2

```bash
npx.cmd wrangler login
npx.cmd wrangler d1 create srivari_dasudu_website_text_data
npx.cmd wrangler d1 execute srivari_dasudu_website_text_data --remote --config ./cloudflare/wrangler.toml --file=./cloudflare/schema.sql
npx.cmd wrangler r2 bucket create srivari-dasudu-media
```

## 2. Set Worker Secrets

```bash
npx.cmd wrangler secret put TEXT_DB_API_KEY --config ./cloudflare/wrangler.toml
npx.cmd wrangler secret put ADMIN_PASSWORD --config ./cloudflare/wrangler.toml
```

## 3. Deploy the Cloudflare Worker

```bash
npx.cmd wrangler deploy --config ./cloudflare/wrangler.toml
```

## 4. Connect the Frontend (`.env` or Admin Panel -> Cloudflare DB & Keys)

```env
VITE_CF_WORKER_URL=https://srivari-dasudu-api.<your-subdomain>.workers.dev
VITE_CF_D1_DATABASE_ID=4ff9943c-17c5-41b1-b79b-ffa04cd49abb
VITE_CF_TEXT_API_KEY=your-text-db-api-key
```
