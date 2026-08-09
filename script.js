const API_BASE = "https://itunes.apple.com/search";

// Mood → iTunes genre/term mapping
const MOOD_TERMS = {
    "Energize" : "energetic",
    "Workout"  : "workout",
    "Relax"    : "relaxing",
    "Commute"  : "ambient",
    "Focus"    : "focus instrumental"
};

let currentAudio  = null;
let isPlaying     = false;

// DOM refs
const playerTitle   = document.getElementById("player-title");
const playerArtist  = document.getElementById("player-artist");
const playerImg     = document.getElementById("player-img");
const mainPlayBtn   = document.getElementById("main-play-btn");
const progressFill  = document.getElementById("progress-fill");
const progressThumb = document.getElementById("progress-thumb");
const progressBar   = document.getElementById("progress-bar");
const currentTimeEl = document.getElementById("current-time");
const totalTimeEl   = document.getElementById("total-time");
const musicGrid     = document.getElementById("music-grid");
const quickGrid     = document.getElementById("quick-grid");
const searchInput   = document.getElementById("search-input");
const loadingEl     = document.getElementById("loading");

// ── FORMAT TIME ──
function formatTime(sec) {
    if (!sec || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
}

// ── FETCH TRACKS FROM iTunes ──
async function fetchTracks(term, limit = 12) {
    const url = `${API_BASE}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}&callback=?`;
    
    return new Promise((resolve) => {
        const callbackName = "cb_" + Math.random().toString(36).slice(2);
        const script = document.createElement("script");
        
        window[callbackName] = (data) => {
            delete window[callbackName];
            document.body.removeChild(script);
            resolve(data.results || []);
        };
        
        script.src = `${API_BASE}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}&callback=${callbackName}`;
        script.onerror = () => resolve([]);
        document.body.appendChild(script);
    });
}

// ── BUILD CARD HTML ──
function buildCard(track) {
    const img    = (track.artworkUrl100 || "").replace("100x100", "300x300");
    const audio  = track.previewUrl || "";
    const title  = track.trackName || "Unknown";
    const artist = track.artistName || "Unknown Artist";
    const dur    = formatTime((track.trackTimeMillis || 0) / 1000);

    return `
    <div class="card"
         data-audio="${audio}"
         data-title="${title}"
         data-artist="${artist}"
         data-img="${img}"
         data-duration="${Math.floor((track.trackTimeMillis||0)/1000)}">
        <div class="card-img">
            ${img
                ? `<img src="${img}" alt="${title}" loading="lazy">`
                : `<div class="card-img-placeholder"></div>`}
            <div class="card-overlay">
                <span class="material-icons card-play-btn">play_circle_filled</span>
            </div>
        </div>
        <div class="card-info">
            <h3 title="${title}">${title}</h3>
            <p>${artist} • ${dur}</p>
        </div>
    </div>`;
}

// ── BUILD QUICK CARD ──
function buildQuickCard(track) {
    const img    = (track.artworkUrl100 || "").replace("100x100", "300x300");
    const audio  = track.previewUrl || "";
    const title  = track.trackName || "Unknown";
    const artist = track.artistName || "Unknown Artist";

    return `
    <div class="quick-card"
         data-audio="${audio}"
         data-title="${title}"
         data-artist="${artist}"
         data-img="${img}"
         data-duration="${Math.floor((track.trackTimeMillis||0)/1000)}">
        <div class="quick-thumb">
            ${img
                ? `<img src="${img}" alt="${title}">`
                : `<div class="quick-thumb-placeholder"></div>`}
            <span class="material-icons quick-play">play_arrow</span>
        </div>
        <div class="quick-info">
            <span class="quick-title">${title}</span>
            <span class="quick-artist">${artist} • Song</span>
        </div>
        <span class="material-icons quick-more">more_vert</span>
    </div>`;
}

// ── RENDER CARDS ──
function renderCards(tracks, container, builder) {
    if (!tracks.length) {
        container.innerHTML = `<p style="color:#aaa;grid-column:1/-1;padding:20px">No tracks found.</p>`;
        return;
    }
    container.innerHTML = tracks.map(builder).join("");
    container.querySelectorAll(".card, .quick-card").forEach(card => {
        card.addEventListener("click", () => playTrack(card));
    });
}

// ── PLAY TRACK ──
function playTrack(card) {
    const audioSrc = card.dataset.audio;
    const title    = card.dataset.title;
    const artist   = card.dataset.artist;
    const img      = card.dataset.img;
    const duration = parseInt(card.dataset.duration) || 30;

    if (!audioSrc) { alert("Preview not available for this track!"); return; }

    // Stop current
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }

    // Update player UI
    playerTitle.textContent   = title;
    playerArtist.textContent  = artist;
    totalTimeEl.textContent   = formatTime(duration);
    progressFill.style.width  = "0%";
    progressThumb.style.left  = "0%";
    currentTimeEl.textContent = "0:00";

    if (img) {
        playerImg.style.background = "none";
        playerImg.innerHTML = `<img src="${img}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">`;
    } else {
        playerImg.innerHTML = "";
        playerImg.style.background = "#444";
    }

    // Play audio
    currentAudio = new Audio(audioSrc);
    currentAudio.play().then(() => {
        isPlaying = true;
        mainPlayBtn.textContent = "pause_circle_filled";

        currentAudio.addEventListener("timeupdate", () => {
            const pct = (currentAudio.currentTime / currentAudio.duration) * 100;
            progressFill.style.width  = pct + "%";
            progressThumb.style.left  = pct + "%";
            currentTimeEl.textContent = formatTime(currentAudio.currentTime);
        });

        currentAudio.addEventListener("ended", () => {
            isPlaying = false;
            mainPlayBtn.textContent   = "play_circle_filled";
            progressFill.style.width  = "0%";
            progressThumb.style.left  = "0%";
            currentTimeEl.textContent = "0:00";
        });

    }).catch(() => {
        alert("Could not play this track. Try another!");
    });
}

// ── PLAY/PAUSE BUTTON ──
mainPlayBtn.addEventListener("click", () => {
    if (!currentAudio) return;
    if (isPlaying) {
        currentAudio.pause();
        isPlaying = false;
        mainPlayBtn.textContent = "play_circle_filled";
    } else {
        currentAudio.play();
        isPlaying = true;
        mainPlayBtn.textContent = "pause_circle_filled";
    }
});

// ── SEEK ──
progressBar.addEventListener("click", (e) => {
    if (!currentAudio || !currentAudio.duration) return;
    const rect = progressBar.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    currentAudio.currentTime = pct * currentAudio.duration;
});

// ── CHIP SELECTION ──
const chips = document.querySelectorAll(".chip");
chips.forEach(chip => {
    chip.addEventListener("click", async () => {
        chips.forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        const term = MOOD_TERMS[chip.textContent.trim()] || "pop";
        loadingEl.style.display = "flex";
        musicGrid.innerHTML = "";
        const tracks = await fetchTracks(term, 12);
        loadingEl.style.display = "none";
        renderCards(tracks, musicGrid, buildCard);
    });
});

// ── SEARCH ──
let searchTimer;
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
        const q = searchInput.value.trim();
        if (!q) { loadInitial(); return; }
        loadingEl.style.display = "flex";
        musicGrid.innerHTML = "";
        const tracks = await fetchTracks(q, 12);
        loadingEl.style.display = "none";
        renderCards(tracks, musicGrid, buildCard);
    }, 700);
});

// ── INITIAL LOAD ──
async function loadInitial() {
    loadingEl.style.display = "flex";
    musicGrid.innerHTML = "";
    quickGrid.innerHTML = "";

    const [listenAgain, quickPicks] = await Promise.all([
        fetchTracks("top hits 2024", 12),
        fetchTracks("chill vibes",   8),
    ]);

    loadingEl.style.display = "none";
    renderCards(listenAgain, musicGrid, buildCard);
    renderCards(quickPicks,  quickGrid, buildQuickCard);
}

document.addEventListener("DOMContentLoaded", loadInitial);