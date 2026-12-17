function norm(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function artistTokens(value) {
  return norm(value).split(/\s+/).filter(w =>
    w && !["the", "and", "x", "feat", "featuring", "with"].includes(w)
  );
}

function artistMatches(wanted, actual) {
  const w = artistTokens(wanted);
  const a = norm(actual);
  return w.length > 0 && w.every(token => a.includes(token));
}

async function deezerCover(album, artist) {
  const q = encodeURIComponent(`${album} ${artist}`);
  const response = await fetch(`https://api.deezer.com/search/album?q=${q}&limit=50`);
  if (!response.ok) return null;
  const payload = await response.json();
  const rows = Array.isArray(payload.data) ? payload.data : [];
  const match = rows.find(item =>
    norm(item.title) === norm(album) &&
    item.artist && artistMatches(artist, item.artist.name) &&
    typeof item.cover_xl === "string" &&
    item.cover_xl.startsWith("https://")
  );
  return match ? {url:match.cover_xl, source:"Deezer", title:match.title, artist:match.artist.name} : null;
}

async function musicBrainzCover(album, artist) {
  const query = `releasegroup:"${album.replace(/["\\]/g, " ")}" AND artist:"${artist.replace(/["\\]/g, " ")}"`;
  const url = "https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=20&query=" + encodeURIComponent(query);
  const response = await fetch(url, {
    headers: {
      "Accept": "application/json",
      "User-Agent": "TZM-Music-Archive/1.0 (personal music review archive; artwork lookup)"
    }
  });
  if (!response.ok) return null;
  const payload = await response.json();
  const groups = Array.isArray(payload["release-groups"]) ? payload["release-groups"] : [];

  const match = groups.find(group => {
    const credited = (group["artist-credit"] || []).map(part =>
      typeof part === "string" ? part : (part.name || (part.artist && part.artist.name) || "")
    ).join(" ");
    return norm(group.title) === norm(album) &&
      artistMatches(artist, credited) &&
      group.id;
  });
  if (!match) return null;

  const coverResponse = await fetch(`https://coverartarchive.org/release-group/${match.id}`, {
    headers: {"Accept":"application/json"}
  });
  if (coverResponse.status === 404) return null;
  if (!coverResponse.ok) return null;
  const covers = await coverResponse.json();
  const front = (covers.images || []).find(image => image.front === true && image.approved === true);
  const imageUrl = front && front.thumbnails && (front.thumbnails["500"] || front.thumbnails.large);
  if (!imageUrl && !(front && front.image)) return null;
  return {
    url: imageUrl || front.image,
    source:"MusicBrainz / Cover Art Archive",
    title:match.title,
    artist:artist
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "public, s-maxage=2592000, stale-while-revalidate=604800");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Access-Control-Allow-Methods", "GET");

  const album = String(req.query.album || "").trim();
  const artist = String(req.query.artist || "").trim();

  if (!album || !artist || album.length > 180 || artist.length > 180) {
    return res.status(400).json({error:"Album and artist are required."});
  }

  try {
    let result = await deezerCover(album, artist);
    if (!result) result = await musicBrainzCover(album, artist);
    if (!result) return res.status(404).json({error:"No verified exact-match cover found."});
    return res.status(200).json(result);
  } catch (error) {
    return res.status(502).json({error:"Artwork lookup temporarily unavailable."});
  }
};
