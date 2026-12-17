// Vercel serverless function: exact-match public album artwork lookup.
// Spotify CDN overrides are stored in artwork.json; this endpoint fills gaps
// using Deezer's public catalogue, then the browser falls back to MusicBrainz.
function norm(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=2592000, stale-while-revalidate=604800");
  res.setHeader("X-Content-Type-Options", "nosniff");

  const album = String(req.query.album || "").trim();
  const artist = String(req.query.artist || "").trim();

  if (!album || !artist || album.length > 180 || artist.length > 180) {
    return res.status(400).json({error:"Album and artist are required."});
  }

  try {
    const query = encodeURIComponent(`${album} ${artist}`);
    const response = await fetch(`https://api.deezer.com/search/album?q=${query}&limit=25`);
    if (!response.ok) return res.status(502).json({error:"Artwork catalogue unavailable."});

    const payload = await response.json();
    const wantedAlbum = norm(album);
    const wantedArtist = norm(artist);
    const results = Array.isArray(payload.data) ? payload.data : [];

    const exact = results.find(item =>
      norm(item.title) === wantedAlbum &&
      norm(item.artist && item.artist.name) === wantedArtist &&
      typeof item.cover_xl === "string" &&
      item.cover_xl.startsWith("https://")
    );

    if (!exact) return res.status(404).json({error:"No exact catalogue match."});

    return res.status(200).json({
      title: exact.title,
      artist: exact.artist.name,
      url: exact.cover_xl,
      source: "Deezer"
    });
  } catch (_) {
    return res.status(502).json({error:"Artwork lookup failed."});
  }
};
