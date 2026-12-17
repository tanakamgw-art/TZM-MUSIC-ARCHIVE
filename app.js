let DB = {};
let rankingView = "2025", yearView = "2025";
let verifiedArtwork = {};
const $ = s => document.querySelector(s);
const ART_CACHE_KEY = "tzm-artwork-cache-v3";
let artCache = {};
try {
  const saved = JSON.parse(localStorage.getItem(ART_CACHE_KEY) || "{}");
  if (saved && typeof saved === "object" && !Array.isArray(saved)) artCache = saved;
} catch (_) { localStorage.removeItem(ART_CACHE_KEY); }
const artQueue = [];
let artBusy = false;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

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
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function normal(s) {
  return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function scoreText(n) { return Number(n).toFixed(2).replace(/0+$/, "").replace(/\.$/, ""); }
function albumKey(a) { return normal(a.album) + "|" + normal(a.artist) + "|" + a.year; }

/* Apply requested score corrections to the loaded source records. */
function applyRequestedRatingUpdates() {
  const p = (DB["2025"] || []).filter(a => normal(a.album) === "pinata" && normal(a.artist).includes("freddie gibbs"));
  if (p.length === 1) p[0].rating = 7.6;
  else console.warn("Piñata update skipped: expected one matching record.");
  const f = (DB["2026"] || []).filter(a => normal(a.album) === "the fall off" && normal(a.artist) === "j cole");
  if (f.length === 1) f[0].rating = 9.0;
  else console.warn("The Fall-off update skipped: expected one matching record.");
}

/* Use a manually verified Spotify CDN image first. Otherwise request a strict
   title/artist match from the same-origin Vercel artwork endpoint. MusicBrainz
   remains the final fallback for records not found in Deezer's public catalogue. */
async function findCover(a) {
  const key = albumKey(a);
  if (verifiedArtwork[key]) return verifiedArtwork[key];

  try {
    const params = new URLSearchParams({album: a.album, artist: a.artist});
    const response = await fetch("/api/artwork?" + params.toString(), {credentials:"same-origin"});
    if (response.ok) {
      const result = await response.json();
      if (result && result.url) return result.url;
    }
  } catch (e) {
    console.warn("Primary artwork catalogue unavailable for", a.album, e);
  }

  const title = String(a.album || "").replace(/["\\]/g, " ").trim();
  const artist = String(a.artist || "").replace(/["\\]/g, " ").trim();
  const q = `releasegroup:"${title}" AND artist:"${artist}"`;
  const url = "https://musicbrainz.org/ws/2/release-group/?fmt=json&limit=8&query=" + encodeURIComponent(q);
  const res = await fetch(url, {headers:{"Accept":"application/json"}});
  if (!res.ok) throw new Error("MusicBrainz " + res.status);
  const groups = (await res.json())["release-groups"] || [];
  const wanted = normal(a.album), artistWords = normal(a.artist).split(" ").filter(Boolean);
  const match = groups.find(g => {
    const credits = normal((g["artist-credit"] || []).map(x => typeof x === "string" ? x : (x.name || x.artist?.name || "")).join(" "));
    return normal(g.title) === wanted && artistWords.length && artistWords.every(w => credits.includes(w)) && g.id;
  });
  if (!match) return null;
  const cover = await fetch(`https://coverartarchive.org/release-group/${match.id}`, {headers:{"Accept":"application/json"}});
  if (cover.status === 404) return null;
  if (!cover.ok) throw new Error("Cover Art Archive " + cover.status);
  const data = await cover.json();
  const front = (data.images || []).find(x => x.front && x.approved === true);
  return front?.thumbnails?.["500"] || front?.image || null;
}
function saveArtCache() {
  try {
    const entries = Object.entries(artCache).slice(-400);
    localStorage.setItem(ART_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch (_) {}
}
function setArtwork(el, url, a) {
  if (!el || !url) return;
  const img = document.createElement("img");
  img.loading = "lazy"; img.decoding = "async"; img.referrerPolicy = "no-referrer";
  img.alt = `${a.album} by ${a.artist} album cover`; img.src = url;
  img.onerror = () => { el.textContent = "Artwork unavailable"; el.classList.add("cover-unavailable"); };
  el.replaceChildren(img);
}
function art(a, el) {
  if (!el) return;
  const key = albumKey(a);
  const direct = verifiedArtwork[key];
  if (direct) { setArtwork(el, direct, a); return; }
  const item = artCache[key];
  if (item?.url) { setArtwork(el, item.url, a); return; }
  if (item?.missing && Date.now() - item.checkedAt < 7*86400000) { el.textContent = "No verified cover found"; return; }
  el.textContent = "Finding verified artwork…";
  artQueue.push({a,el,key}); runArtQueue();
}
async function runArtQueue() {
  if (artBusy) return;
  artBusy = true;
  while (artQueue.length) {
    const {a,el,key} = artQueue.shift();
    if (!document.contains(el)) continue;
    try {
      const url = await findCover(a);
      artCache[key] = {url:url || null,missing:!url,checkedAt:Date.now()}; saveArtCache();
      if (document.contains(el)) {
        if (url) setArtwork(el,url,a);
        else el.textContent = "No verified cover found";
      }
    } catch (e) {
      console.warn("Artwork lookup issue:",a.album,e);
      if (document.contains(el)) el.textContent = "Artwork lookup unavailable";
    }
    // Keep MusicBrainz requests within its published one-request-per-second limit.
    await sleep(1100);
  }
  artBusy = false;
}
function card(a,i,large=false) {
  const d=document.createElement("article"); d.className="album-card"+(large?" podium":"");
  d.innerHTML=`<div class="cover">${safe(String(a.album||"").slice(0,2).toUpperCase())}</div>
  <div class="card-info"><div class="rank">#${i+1}</div><h3>${safe(a.album)}</h3>
  <div class="artist">${safe(a.artist)} · ${safe(a.year)}</div><div class="score">${scoreText(a.rating)}<small>/10</small></div>
  <div class="top-song">Personal top song: ${safe(a.topSong||"Not specified")}</div>
  <a class="music-link" target="_blank" rel="noopener noreferrer" href="https://music.youtube.com/search?q=${encodeURIComponent(a.album+" "+a.artist)}">Find on YouTube Music ↗</a>
  <a class="music-link" target="_blank" rel="noopener noreferrer" href="https://open.spotify.com/search/${encodeURIComponent(a.album+" "+a.artist)}">Find on Spotify ↗</a></div>`;
  art(a,d.querySelector(".cover")); return d;
}
function current() {
  return rankingView==="all" ? [...DB["2025"],...DB["2026"]].sort((a,b)=>b.rating-a.rating) : [...DB[rankingView]].sort((a,b)=>b.rating-a.rating);
}
function init() {
  const years=[...new Set([...DB["2025"],...DB["2026"]].map(a=>a.year))].sort((a,b)=>b-a);
  $("#rankYear").innerHTML='<option value="">All release years</option>'+years.map(y=>`<option>${safe(y)}</option>`).join("");
  renderRank(); renderYear(); $("#yearNow").textContent=new Date().getFullYear();
  loadComments("rank"); loadComments("year");
}
function renderRank() {
  const all=current(),q=$("#rankSearch").value.toLowerCase(),g=$("#rankGenre").value,y=$("#rankYear").value;
  const list=all.filter(a=>(!q||(a.album+" "+a.artist+" "+a.topSong).toLowerCase().includes(q))&&(!g||genre(a)===g)&&(!y||String(a.year)===y));
  $("#rankCount").textContent=list.length+" albums";
  const grid=$("#rankingGrid"); grid.replaceChildren();
  list.forEach((a,i)=>grid.append(card(a,i,rankingView==="all"?i===0:i<3)));
}
function renderYear() {
  const list=DB[yearView].filter(a=>a.year===Number(yearView)).sort((a,b)=>b.rating-a.rating);
  $("#yearList").replaceChildren();
  list.forEach((a,i)=>{
    const el=document.createElement("div"); el.className="year-row"+(i<3?" featured":"");
    el.innerHTML=`${i<3?'<div class="cover"></div>':""}<div class="detail"><div class="rank">#${i+1}</div><h3>${safe(a.album)}</h3><p>${safe(a.artist)}</p></div><div class="score">${scoreText(a.rating)}/10</div>`;
    if(i<3) art(a,el.querySelector(".cover")); $("#yearList").append(el);
  });
}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{
  rankingView=b.dataset.view; document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x===b)); renderRank();
});
document.querySelectorAll("[data-year]").forEach(b=>b.onclick=()=>{
  yearView=b.dataset.year; document.querySelectorAll("[data-year]").forEach(x=>x.classList.toggle("active",x===b)); renderYear();
});
["#rankSearch","#rankGenre","#rankYear"].forEach(s=>$(s).addEventListener("input",renderRank));

function loadComments(which) {
  const area=which==="rank"?"#comments":"#yearComments",key="tzm-comments-"+which; let items=[];
  try { const parsed=JSON.parse(localStorage.getItem(key)||"[]"); if(Array.isArray(parsed)) items=parsed.slice(0,100); }
  catch(_){localStorage.removeItem(key);}
  const host=$(area); host.replaceChildren();
  if(!items.length){const p=document.createElement("p");p.className="muted";p.textContent="No comments yet. Start the conversation.";host.append(p);return;}
  items.forEach(c=>{
    const item=document.createElement("div");item.className="comment";
    const name=document.createElement("strong");name.textContent=String(c.name||"");
    const date=document.createElement("small");date.textContent=" · "+String(c.date||"");
    const body=document.createElement("div");body.textContent=String(c.text||"");
    item.append(name,date,body);host.append(item);
  });
}
function post(which) {
  const n=$(which==="rank"?"#commentName":"#yearName"),t=$(which==="rank"?"#commentText":"#yearText");
  if(!n.value.trim()||!t.value.trim())return alert("Please add your name and a comment.");
  const key="tzm-comments-"+which;let items=[];
  try{const parsed=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(parsed))items=parsed;}catch(_){}
  items.unshift({name:n.value.trim().slice(0,50),text:t.value.trim().slice(0,1000),date:new Date().toLocaleDateString()});
  try{localStorage.setItem(key,JSON.stringify(items.slice(0,100)));}catch(_){alert("This browser could not save the comment.");return;}
  n.value="";t.value="";loadComments(which);
}
$("#postComment").onclick=()=>post("rank");
$("#yearPost").onclick=()=>post("year");
$(".menu").onclick=()=>document.querySelector("nav").classList.toggle("open");
document.querySelectorAll("nav a").forEach(a=>a.onclick=()=>document.querySelector("nav").classList.remove("open"));

Promise.all([
  fetch("albums.json",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw new Error("Could not load albums.json");return r.json();}),
  fetch("artwork.json",{credentials:"same-origin"}).then(r=>r.ok?r.json():{})
])
.then(([d,art])=>{
  if(!d||!Array.isArray(d["2025"])||!Array.isArray(d["2026"]))throw new Error("Album data format is invalid");
  DB=d; verifiedArtwork=(art && typeof art==="object" && !Array.isArray(art))?art:{};
  applyRequestedRatingUpdates();init();
})
.catch(e=>{console.error(e);const grid=$("#rankingGrid");if(grid)grid.textContent="The album list could not be loaded. Please refresh the page.";});
