TZM MUSIC ARCHIVE — UPDATE PACKAGE

UPLOAD THESE TWO FILES TO THE ROOT OF YOUR EXISTING GITHUB REPOSITORY:
1. app.js (replace the existing file)
2. vercel.json (add this new file)

Do not delete or replace albums.json, index.html, or style.css.
Commit the changes. Vercel should redeploy automatically.

RATING CORRECTIONS
- Piñata — Freddie Gibbs, Madlib: 7.6/10 (2025)
- The Fall-off — J. Cole: 9.0/10 (2026)
The corrections are applied to the loaded records, so score-based rankings and year lists use the corrected scores.

ARTWORK
The app searches MusicBrainz release groups and the Cover Art Archive. It requires an exact normalized album title and artist match, and uses approved front-cover art. Uncertain matches remain placeholders rather than showing a potentially incorrect cover. Requests are serialised at roughly one per second and cached in the visitor's browser.
This is an improvement, not a completed manual audit of all 198 covers. A reliable full audit still needs to inspect each result. A server-side artwork manifest/proxy is the next step for better shared caching and rate-limit control.

SECURITY / COMMENTS
vercel.json adds browser security response headers. If you add other external scripts, services, fonts, or analytics later, the Content-Security-Policy will need review.
Comments remain local to each visitor's browser; they are not shared publicly. Shared comments require a database, authentication/moderation decisions, and spam protection.
