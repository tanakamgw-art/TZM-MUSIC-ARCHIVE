let DB = {};
let rankingView = "2025", yearView = "2025";
const $ = s => document.querySelector(s);
const ART_CACHE_KEY = "tzm-artwork-cache-v1";
const artCache = JSON.parse(localStorage.getItem(ART_CACHE_KEY) || "{}");
const artQueue = [];
let artBusy = false;

function genre(a) {
  const s = (a.artist + " " + a.album).toLowerCase();
  if (/drake|cole|kendrick|nas|2pac|jay-z|kanye|freddie|benny|vince|baby keem|travis|dave|mob|juice|westside|denzel|idk|odumodu|jack harlow|isaiah|mos def|pozer|offset|cordae|bigx|conway|lupe|tory|kid cudi|jaden|\$not/.test(s)) return "Hip-hop";
  if (/brent|mary j|swv|sade|r&b|alicia|mariah|raveena|kali|the weeknd|silk sonic|asap/.test(s)) return "R&B";
  if (/billie|taylor|dua lipa|ariana|bruno|bad bunny|pinkpantheress|olivia/.test(s)) return "Pop";
  if (/strokes|cranberries|beach boys|abba|cage the elephant|wolf alice|coldplay|wet leg|last dinner party/.test(s)) return "Rock";
  if (/beabadoobee|clairo|marias|rex orange|suki waterhouse|bongeziwe|beatenberg|jigitz/.test(s)) return "Indie";
  return "Other";
}
function safe(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function normal(s) {
  return String(s || "").toLowerCase().normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function scoreText(n) {
  return Number(n).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
function albumKey(a) { return normal(a.album) + "|" + normal(a.artist) + "|" + a.year; }

/* A one-time display/data override, so The Fall-off is 9.3 everywhere
   without changing any other rating or album entry. */
function applyRequestedRatingUpdate() {
  const matches = (DB["2026"] || []).filter(a =>
    normal(a.album) === "the fall off" && normal(a.artist) === "j cole"
  );
  if (matches.length === 1) matches[0].rating = 9.3;
  else console.warn("Could not uniquely identify The Fall-off entry; no rating override applied.");
}

/* Artwork lookup: MusicBrainz identifies the release group, then the
   Cover Art Archive supplies its front cover. No iTunes dependency. */
async function findCover(a) {
  const query = `releasegroup:"${a.album.replace(/"/g, '\\"')}" AND artist:"${a.artist.replace(/"/g, '\\"')}"`;
  const url = "https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=5&query=" + encodeURIComponent(query);
  const response = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!response.ok) throw new Error("MusicBrainz lookup failed");
  const data = await response.json();
  const groups = data["release-groups"] || [];
  const wantAlbum = normal(a.album), wantArtist = normal(a.artist);
  const candidates = groups.map(g => {
    const artistNames = (g["artist-credit"] || []).map(x => typeof x === "string" ? x : x.name).join(" ");
    const titleMatch = normal(g.title) === wantAlbum;
    const artistMatch = normal(artistNames).includes(wantArtist) || wantArtist.includes(normal(artistNames));
    return { g, titleMatch, artistMatch, score: (titleMatch ? 2 : 0) + (artistMatch ? 1 : 0) };
  }).sort((x,y) => y.score - x.score);
  const best = candidates[0];
  if (!best || !best.titleMatch || !best.artistMatch || !best.g.id) return null;

  const coverResponse = await fetch(`https://coverartarchive.org/release-group/${best.g.id}`);
  if (!coverResponse.ok) return null;
  const coverData = await coverResponse.json();
  const front = (coverData.images || []).find(x => x.front && x.approved !== false)
    || (coverData.images || []).find(x => x.approved !== false);
  return front?.thumbnails?.["500"] || front?.image || null;
}
function setArtwork(el, url, a) {
  if (!el || !url) return;
  const img = document.createElement("img");
  img.loading = "lazy";
  img.alt = `${a.album} by ${a.artist} album cover`;
  img.src = url;
  img.onerror = () => {
    el.innerHTML = '<span class="cover-missing">Artwork unavailable</span>';
    el.classList.add("cover-unavailable");
  };
  el.replaceChildren(img);
}
function art(a, el) {
  if (!el) return;
  const key = albumKey(a);
  if (artCache[key]) {
    if (artCache[key].url) setArtwork(el, artCache[key].url, a);
    else el.innerHTML = '<span class="cover-missing">Artwork not verified yet</span>';
    return;
  }
  el.innerHTML = '<span class="cover-loading">Finding official artwork…</span>';
  artQueue.push({a, el, key});
  runArtQueue();
}
async function runArtQueue() {
  if (artBusy) return;
  artBusy = true;
  while (artQueue.length) {
    const {a, el, key} = artQueue.shift();
    if (!document.contains(el)) continue;
    try {
      const url = await findCover(a);
      artCache[key] = {url: url || null, checkedAt: Date.now()};
      localStorage.setItem(ART_CACHE_KEY, JSON.stringify(artCache));
      if (url) setArtwork(el, url, a);
      else el.innerHTML = '<span class="cover-missing">Official cover not found</span>';
    } catch (e) {
      console.warn("Artwork lookup issue:", a.album, e);
      el.innerHTML = '<span class="cover-missing">Artwork lookup unavailable</span>';
    }
    /* MusicBrainz asks clients to keep requests to roughly one per second. */
    await new Promise(resolve => setTimeout(resolve, 1100));
  }
  artBusy = false;
}
function card(a, i, large=false) {
  const d = document.createElement("article");
  d.className = "album-card" + (large ? " podium" : "");
  d.innerHTML = `<div class="cover">${safe(a.album.slice(0,2).toUpperCase())}</div>
    <div class="card-info"><div class="rank">#${i+1}</div>
    <h3>${safe(a.album)}</h3><div class="artist">${safe(a.artist)} · ${a.year}</div>
    <div class="score">${scoreText(a.rating)}<small>/10</small></div>
    <div class="top-song">Personal top song: ${safe(a.topSong || "Not specified")}</div>
    <a class="music-link" target="_blank" rel="noopener noreferrer"
      href="https://music.youtube.com/search?q=${encodeURIComponent(a.album+" "+a.artist)}">Find on YouTube Music ↗</a>
    <a class="music-link" target="_blank" rel="noopener noreferrer"
      href="https://open.spotify.com/search/${encodeURIComponent(a.album+" "+a.artist)}">Find on Spotify ↗</a></div>`;
  art(a, d.querySelector(".cover"));
  return d;
}
function current() {
  return rankingView === "all"
    ? [...DB["2025"], ...DB["2026"]].sort((a,b) => b.rating-a.rating)
    : [...DB[rankingView]].sort((a,b) => b.rating-a.rating);
}
function init() {
  const years = [...new Set([...DB["2025"], ...DB["2026"]].map(a => a.year))].sort((a,b) => b-a);
  $("#rankYear").innerHTML = '<option value="">All release years</option>' + years.map(y => `<option>${y}</option>`).join("");
  renderRank(); renderYear();
  $("#yearNow").textContent = new Date().getFullYear();
  loadComments("rank"); loadComments("year");
}
function renderRank() {
  const all = current(), q = $("#rankSearch").value.toLowerCase(), g = $("#rankGenre").value, y = $("#rankYear").value;
  const list = all.filter(a =>
    (!q || (a.album+" "+a.artist+" "+a.topSong).toLowerCase().includes(q)) &&
    (!g || genre(a) === g) && (!y || String(a.year) === y)
  );
  $("#rankCount").textContent = list.length + " albums";
  const grid = $("#rankingGrid"); grid.innerHTML = "";
  list.forEach((a,i) => grid.append(card(a,i,rankingView === "all" ? i===0 : i<3)));
}
function renderYear() {
  const list = DB[yearView].filter(a => a.year === Number(yearView)).sort((a,b) => b.rating-a.rating);
  $("#yearList").innerHTML = "";
  list.forEach((a,i) => {
    const el = document.createElement("div");
    el.className = "year-row" + (i<3 ? " featured" : "");
    el.innerHTML = `${i<3 ? '<div class="cover"></div>' : ""}
      <div class="detail"><div class="rank">#${i+1}</div><h3>${safe(a.album)}</h3><p>${safe(a.artist)}</p></div>
      <div class="score">${scoreText(a.rating)}/10</div>`;
    if (i<3) art(a, el.querySelector(".cover"));
    $("#yearList").append(el);
  });
}
document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => {
  rankingView = b.dataset.view;
  document.querySelectorAll("[data-view]").forEach(x => x.classList.toggle("active", x===b));
  renderRank();
});
document.querySelectorAll("[data-year]").forEach(b => b.onclick = () => {
  yearView = b.dataset.year;
  document.querySelectorAll("[data-year]").forEach(x => x.classList.toggle("active", x===b));
  renderYear();
});
["#rankSearch","#rankGenre","#rankYear"].forEach(s => $(s).addEventListener("input", renderRank));

function loadComments(which) {
  const area = which==="rank" ? "#comments" : "#yearComments", key = "tzm-comments-"+which;
  let items = [];
  try { items = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
  $(area).innerHTML = items.map(c =>
    `<div class="comment"><strong>${safe(c.name)}</strong><small> · ${safe(c.date)}</small><div>${safe(c.text)}</div></div>`
  ).join("") || '<p class="muted">No comments yet. Start the conversation.</p>';
}
function post(which) {
  const n = $(which==="rank" ? "#commentName" : "#yearName");
  const t = $(which==="rank" ? "#commentText" : "#yearText");
  if (!n.value.trim() || !t.value.trim()) return alert("Please add your name and a comment.");
  const key = "tzm-comments-"+which;
  let items = [];
  try { items = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
  items.unshift({name:n.value.trim().slice(0,50), text:t.value.trim().slice(0,1000), date:new Date().toLocaleDateString()});
  localStorage.setItem(key, JSON.stringify(items.slice(0,100)));
  n.value = ""; t.value = ""; loadComments(which);
}
$("#postComment").onclick = () => post("rank");
$("#yearPost").onclick = () => post("year");
$(".menu").onclick = () => document.querySelector("nav").classList.toggle("open");
document.querySelectorAll("nav a").forEach(a => a.onclick = () => document.querySelector("nav").classList.remove("open"));

fetch("albums.json")
  .then(r => { if (!r.ok) throw new Error("Could not load albums.json"); return r.json(); })
  .then(d => { DB = d; applyRequestedRatingUpdate(); init(); })
  .catch(e => {
    console.error(e);
    const grid = $("#rankingGrid");
    if (grid) grid.textContent = "The album list could not be loaded. Please refresh the page.";
  });
