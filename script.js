const API_BASE = "https://itunes.apple.com/search";

const MOOD_TERMS = {
    "Energize": "energetic pop",
    "Workout":  "workout hip hop",
    "Relax":    "relaxing acoustic",
    "Commute":  "indie pop",
    "Focus":    "instrumental focus"
};

let currentAudio = null;
let isPlaying    = false;

// ── DOM ──
const $ = id => document.getElementById(id);
const playerTitle   = $("player-title");
const playerArtist  = $("player-artist");
const playerImg     = $("player-img");
const mainPlayBtn   = $("main-play-btn");
const progressFill  = $("progress-fill");
const progressDot   = $("progress-dot");
const progressBar   = $("progress-bar");
const currentTimeEl = $("current-time");
const totalTimeEl   = $("total-time");
const musicGrid     = $("music-grid");
const quickGrid     = $("quick-grid");
const searchInput   = $("search-input");
const loadingEl     = $("loading");
const sidebar       = $("sidebar");
const menuBtn       = $("menu-btn");
const overlay       = $("sidebar-overlay");

// ── MENU TOGGLE ──
function isMobile() { return window.innerWidth <= 900; }

menuBtn.addEventListener("click", function(e) {
    e.stopPropagation();
    if (isMobile()) {
        const isOpen = sidebar.classList.contains("open");
        if (isOpen) {
            sidebar.classList.remove("open");
            overlay.classList.remove("show");
        } else {
            sidebar.classList.add("open");
            overlay.classList.add("show");
        }
    }
    // Desktop: no toggle needed, sidebar always visible
});

overlay.addEventListener("click", function() {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
});

window.addEventListener("resize", function() {
    if (!isMobile()) {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
    }
});

// ── TIME FORMAT ──
function fmt(sec) {
    if (!sec || isNaN(sec)) return "0:00";
    return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,"0")}`;
}

// ── FETCH ──
function fetchTracks(term, limit) {
    return new Promise(resolve => {
        const cb = "cb_" + Math.random().toString(36).slice(2);
        const s  = document.createElement("script");
        window[cb] = d => { delete window[cb]; s.remove(); resolve(d.results || []); };
        s.onerror  = () => { delete window[cb]; s.remove(); resolve([]); };
        s.src = `${API_BASE}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}&callback=${cb}`;
        document.body.appendChild(s);
    });
}

// ── CARD HTML ──
function cardHTML(t) {
    const img = (t.artworkUrl100||"").replace("100x100","300x300");
    const dur = fmt((t.trackTimeMillis||0)/1000);
    const title  = (t.trackName||"Unknown").replace(/"/g,"&quot;");
    const artist = (t.artistName||"").replace(/"/g,"&quot;");
    const audio  = t.previewUrl||"";
    return `<div class="card" data-audio="${audio}" data-title="${title}" data-artist="${artist}" data-img="${img}" data-dur="${Math.floor((t.trackTimeMillis||0)/1000)}">
        <div class="card-img">
            ${img ? `<img src="${img}" loading="lazy" alt="${title}">` : `<div class="card-img-placeholder"></div>`}
            <div class="card-overlay"><span class="material-icons card-play-icon">play_circle_filled</span></div>
        </div>
        <div class="card-info"><h3>${t.trackName||"Unknown"}</h3><p>${t.artistName||""} • ${dur}</p></div>
    </div>`;
}

function quickHTML(t) {
    const img = (t.artworkUrl100||"").replace("100x100","200x200");
    const title  = (t.trackName||"Unknown").replace(/"/g,"&quot;");
    const artist = (t.artistName||"").replace(/"/g,"&quot;");
    const audio  = t.previewUrl||"";
    return `<div class="quick-card" data-audio="${audio}" data-title="${title}" data-artist="${artist}" data-img="${img}" data-dur="${Math.floor((t.trackTimeMillis||0)/1000)}">
        <div class="quick-thumb">
            ${img ? `<img src="${img}" alt="${title}">` : `<div class="quick-thumb-placeholder"></div>`}
            <span class="material-icons quick-play">play_arrow</span>
        </div>
        <div class="quick-info">
            <span class="quick-title">${t.trackName||"Unknown"}</span>
            <span class="quick-artist">${t.artistName||""} • Song</span>
        </div>
        <span class="material-icons quick-more">more_vert</span>
    </div>`;
}

// ── RENDER ──
function render(tracks, el, fn) {
    if (!tracks.length) {
        el.innerHTML = `<p style="color:#aaa;padding:20px;grid-column:1/-1">No tracks found.</p>`;
        return;
    }
    el.innerHTML = tracks.map(fn).join("");
    el.querySelectorAll(".card,.quick-card").forEach(c => {
        c.addEventListener("click", () => play(c));
    });
}

// ── PLAY ──
function play(card) {
    const src    = card.dataset.audio;
    const title  = card.dataset.title;
    const artist = card.dataset.artist;
    const img    = card.dataset.img;
    const dur    = parseInt(card.dataset.dur)||30;

    if (!src) { alert("Preview not available for this track!"); return; }
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }

    // Update UI
    playerTitle.textContent  = title;
    playerArtist.textContent = artist;
    totalTimeEl.textContent  = fmt(dur);
    progressFill.style.width = "0%";
    progressDot.style.left   = "0%";
    currentTimeEl.textContent = "0:00";
    playerImg.innerHTML = img
        ? `<img src="${img}" alt="${title}" style="width:100%;height:100%;object-fit:cover;display:block;">`
        : "";
    playerImg.style.background = img ? "none" : "#444";

    // Play
    currentAudio = new Audio(src);
    currentAudio.play()
        .then(() => {
            isPlaying = true;
            mainPlayBtn.querySelector(".material-icons").textContent = "pause_circle_filled";

            currentAudio.addEventListener("timeupdate", () => {
                if (!currentAudio.duration) return;
                const pct = (currentAudio.currentTime / currentAudio.duration) * 100;
                progressFill.style.width = pct + "%";
                progressDot.style.left   = pct + "%";
                currentTimeEl.textContent = fmt(currentAudio.currentTime);
            });

            currentAudio.addEventListener("ended", () => {
                isPlaying = false;
                mainPlayBtn.querySelector(".material-icons").textContent = "play_circle_filled";
                progressFill.style.width = "0%";
                progressDot.style.left   = "0%";
                currentTimeEl.textContent = "0:00";
            });
        })
        .catch(() => alert("Could not play this track. Try another!"));
}

// ── PLAY/PAUSE BUTTON ──
mainPlayBtn.addEventListener("click", () => {
    if (!currentAudio) return;
    if (isPlaying) {
        currentAudio.pause();
        isPlaying = false;
        mainPlayBtn.querySelector(".material-icons").textContent = "play_circle_filled";
    } else {
        currentAudio.play();
        isPlaying = true;
        mainPlayBtn.querySelector(".material-icons").textContent = "pause_circle_filled";
    }
});

// ── SEEK ──
progressBar.addEventListener("click", e => {
    if (!currentAudio?.duration) return;
    const r = progressBar.getBoundingClientRect();
    currentAudio.currentTime = ((e.clientX - r.left) / r.width) * currentAudio.duration;
});

// ── CHIPS ──
document.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", async () => {
        document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        loadingEl.style.display = "flex";
        musicGrid.innerHTML = "";
        const tracks = await fetchTracks(MOOD_TERMS[chip.textContent.trim()] || "pop", 15);
        loadingEl.style.display = "none";
        render(tracks, musicGrid, cardHTML);
    });
});

// ── SEARCH ──
let st;
searchInput.addEventListener("input", () => {
    clearTimeout(st);
    st = setTimeout(async () => {
        const q = searchInput.value.trim();
        if (!q) { loadInitial(); return; }
        loadingEl.style.display = "flex";
        musicGrid.innerHTML = "";
        const tracks = await fetchTracks(q, 15);
        loadingEl.style.display = "none";
        render(tracks, musicGrid, cardHTML);
    }, 700);
});

// ── INIT ──
async function loadInitial() {
    loadingEl.style.display = "flex";
    musicGrid.innerHTML = quickGrid.innerHTML = "";
    const [a, b] = await Promise.all([
        fetchTracks("top hits 2024", 15),
        fetchTracks("bollywood 2024", 9)
    ]);
    loadingEl.style.display = "none";
    render(b, quickGrid, quickHTML);
    render(a, musicGrid, cardHTML);
}

document.addEventListener("DOMContentLoaded", loadInitial);