TZM MUSIC ARCHIVE — ARTWORK UPDATE

Files in this package:
- app.js (replacement)
- artwork.json (verified Spotify artwork URL overrides)
- api/artwork.js (Vercel serverless exact-match artwork lookup)
- vercel.json (security headers)

IMPORTANT:
1. Keep albums.json, index.html, style.css and all other existing site files.
2. Replace the root app.js with this app.js.
3. Add artwork.json to the repository root.
4. Create an api folder in the repository root and add api/artwork.js inside it.
5. Replace vercel.json with this version.
6. Commit the changes and let Vercel redeploy.

Artwork matching:
- The artwork.json entries are direct Spotify CDN image URLs manually checked against Spotify album pages.
- Other records try Deezer's public album catalogue through /api/artwork. The function only accepts an exact normalized album-title AND artist match; it will not use a vaguely similar result.
- If Deezer has no exact match, the existing MusicBrainz / Cover Art Archive lookup remains the fallback.
- No cover is fabricated or guessed. Some less widely distributed releases may still show an unavailable placeholder if no exact official catalogue match exists.
- First page load can take time while the browser resolves uncached artwork. The browser stores successful and missing results locally.

The 2025/2026 album database is not replaced. Piñata remains 7.6/10 and The Fall-off remains 9.0/10 through the existing runtime correction.

This is an artwork-resolution update, not a claim that every one of the 198 covers has already been manually inspected. The static Spotify list currently contains the entries in artwork.json; the strict catalogue lookup is intended to fill the remaining records without substituting unrelated covers.
