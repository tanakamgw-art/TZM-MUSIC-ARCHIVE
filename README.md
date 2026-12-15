# TZM Music Archive — first build

A responsive static website for TZM Music Archive.

## Preview locally
Open `index.html` in a browser. For best results, run a local static server (for example `python -m http.server 8000`) from this folder and visit `http://localhost:8000`.

## Publish
1. Create a GitHub repository and upload all four files: `index.html`, `style.css`, `app.js`, `albums.json`.
2. Import that repository into Vercel.
3. Deploy. Vercel will provide a public `vercel.app` address.

## Important setup notes
- Album entries are supplied from the 2025 spreadsheet and the 2026 list provided in chat.
- Artwork is looked up from the iTunes Search API when a page is viewed. Missing artwork falls back to initials.
- YouTube Music links open a search for the album and artist, rather than claiming a verified official track URL.
- The current comment form is a browser-local prototype. Comments are NOT shared between visitors. To launch public Letterboxd-style discussions, connect a Supabase project and add database-backed comments, moderation, rate limiting, and spam protection before public launch.
- Admin editing/authentication is not implemented in this first static build. Do not publish private credentials in client-side files.
