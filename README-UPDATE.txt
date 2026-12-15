TZM MUSIC ARCHIVE — UPDATE PACKAGE

This is a replacement app.js for the existing website. It does not delete or replace
albums.json, index.html, style.css, or your repository.

WHAT THIS UPDATE DOES
- Changes The Fall-off — J.Cole to 9.3/10 in the website's loaded data.
- Because ranking views sort by rating, it moves to #1 in the 2026 and All Time views.
- Removes the iTunes artwork lookup.
- Looks up a matching MusicBrainz release group and then its front cover in the
  Cover Art Archive. It only accepts an exact normalised album-title and artist match.
- Caches artwork lookups in the visitor's browser.
- Adds Spotify and YouTube Music search links on each album card.

IMPORTANT LIMITATIONS
- This is an artwork discovery system, not a completed human-verified audit of all
  198 album covers. Some albums may have no verified Cover Art Archive image.
- MusicBrainz/Cover Art Archive lookups are rate-limited in the browser to avoid
  sending a burst of requests. Covers will populate progressively.
- Spotify's Web API requires authorised access for metadata searches; this package
  does not scrape Spotify or copy its artwork without the required API setup.
- Comments are still browser-local, as in the existing prototype. They are not shared
  between visitors. A real shared comments system and admin login require a backend.
- The 9.3 change is applied by app.js at runtime. The underlying albums.json remains
  unchanged in this first safe update. A later data-file update can make 9.3 permanent
  in the source JSON once repository write access or a controlled upload is available.

HOW TO APPLY
1. Keep all existing repository files.
2. Replace ONLY app.js with the app.js in this package.
3. Commit the change to the main branch.
4. Vercel should redeploy automatically if its GitHub integration is still connected.
5. Check the 2026 ranking and All Time ranking after deployment.

Do not delete the existing repository or project.
