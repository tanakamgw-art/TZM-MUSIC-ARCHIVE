TZM MUSIC ARCHIVE — ARTWORK + FULL-COVER DISPLAY FIX

This update addresses the cropped album covers and improves the automatic artwork search for the remaining album records.

FILES:
- app.js (retain existing app behaviour)
- artwork.json (existing manually checked Spotify CDN artwork links)
- api/artwork.js (improved server-side artwork resolver)
- artwork-style-fix.css (append these rules to the END of your existing style.css)
- vercel.json (existing security headers)

UPLOAD:
1. Replace root app.js with the app.js in this package.
2. Keep artwork.json in the repository root (replace it with this package's version).
3. Put api/artwork.js inside the repository's api folder.
4. Open your existing style.css and paste the full contents of artwork-style-fix.css at the VERY END. Do not delete the rest of style.css.
5. Keep vercel.json as supplied in the earlier update (this package includes it).
6. Do not replace albums.json, index.html, or any other existing content.
7. Commit and allow Vercel to redeploy.

COVER CROPPING:
The old CSS used object-fit: cover and gave the #1 podium image a 16:9 frame. The new override changes the artwork frame to a square and uses object-fit: contain, so the full cover is visible.

ARTWORK MATCHING:
The resolver now checks Deezer for an exact normalized album title and artist-credit match. If no match exists, it checks MusicBrainz and only accepts an exact release-group title, matching artist credit, and an approved front cover from Cover Art Archive. It returns no image rather than an unrelated guess.
The existing 14 Spotify URLs remain in artwork.json. The other albums are resolved as the cards load; successful results are cached by Vercel for 30 days. Some obscure, regional or very new releases may still have no public catalogue match and will remain placeholders.

NOTES:
- The app will query artwork lazily as albums are displayed.
- Do not upload this as a replacement for the whole repository.
- This is not a claim that all 198 entries have already been manually inspected.
