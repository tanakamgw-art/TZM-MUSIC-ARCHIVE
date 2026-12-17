TZM MUSIC ARCHIVE — ARTWORK BATCH 1

Files in this package:
- artwork.json: keeps all 15 existing manual artwork entries and adds 10 exact-match cover records.
- api/artwork.js: updates the artwork lookup route to normalize two known artist spelling variants in albums.json:
  Daniel Ceasar -> Daniel Caesar
  Lil Yatchy -> Lil Yachty

The following batch-one albums have direct Cover Art Archive front-cover entries in artwork.json:
- Better Dayz — 2Pac
- Son of Spergy — Daniel Ceasar (database spelling retained)
- Illmatic — Nas
- The Black Album — JAY-Z
- After Hours — The Weeknd
- Voulez-Vous — ABBA
- Alone At Prom — Tory Lanez
- Future Nostalgia — Dua Lipa
- Starboy — The Weeknd
- The Melodic Blue (Deluxe) — Baby Keem

The remaining batch-one titles are intentionally not given guessed URLs. They will use the existing automatic Deezer / MusicBrainz lookup when the site requests their artwork:
KOD, Views, The Fall-off, Wet Leg, Ca$ino, The Romantic, The Boy Who Played Harp,
Let's Start Here., EVER SINCE SHEFFIELD, The Fall That Saved Us.

IMPORTANT:
- Do not replace albums.json, app.js, index.html, or style.css with this package.
- Upload artwork.json to the repository root, replacing the existing artwork.json.
- Upload api/artwork.js to the existing api folder, replacing the existing api/artwork.js.
- Commit the two files. Vercel should deploy automatically.
- Ratings, rankings, album records, and layout are not changed by these files.

The Cover Art Archive URLs point to front-cover records catalogued by MusicBrainz. If any image does not load on the live site, report the album title so the URL can be checked.
