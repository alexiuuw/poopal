import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config.js";
import {
  CONSISTENCY_TYPES,
  FRIEND_COLORS,
  FRIEND_EMOJIS,
  LOCATION_PRESETS,
  RATING_META,
  getConsistencyInfo,
} from "./illustrations.js";
import {
  renderConsistencyChart,
  renderHourBucketsChart,
  renderLocationsChart,
  renderPrimaryBarChart,
  renderSquadLeaderboard,
  renderWeekdayChart,
} from "./charts.js";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const LS_KEY = "poopal_state_v1";
const PASSCODE_KEY = "poopal_squad_passcode";

// App State
const state = {
  storageMode: "local", // "supabase" | "sqlite" | "local"
  friends: [],
  logs: [],
  activeFriendId: null,
  selectedConsistency: 4,
  selectedRating: 4,
  selectedCategory: "Home",
  detectedCoords: null,
  // Overview filters
  scope: "me", // "me" | "all"
  period: "year", // "year" | "month"
  selectedYear: new Date().getFullYear(),
  selectedMonth: new Date().getMonth(), // 0-11
  // Add / Edit friend modal state
  editingFriendId: null,
  newFriendEmoji: FRIEND_EMOJIS[1],
  newFriendColor: FRIEND_COLORS[1],
  // Wrapped story state
  wrappedSlides: [],
  wrappedIndex: 0,
};

// DOM helper
const $ = (sel) => document.querySelector(sel);

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function formatLocalDatetimeInput(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getLocationEmoji(name, category) {
  const match = LOCATION_PRESETS.find(
    (p) =>
      p.name.toLowerCase() === (category || "").toLowerCase() ||
      (name || "").toLowerCase().includes(p.name.toLowerCase())
  );
  return match ? match.emoji : "📍";
}

// =========================================================================
// STORAGE LAYER (Supabase Cloud -> SQLite Server -> localStorage fallback)
// =========================================================================
const HAS_SUPABASE = Boolean(
  SUPABASE_URL && SUPABASE_URL.trim() && SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.trim()
);

function sbUrl(path) {
  const base = SUPABASE_URL.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/i, "");
  return `${base}/rest/v1/${path}`;
}

function getSavedPasscode() {
  return localStorage.getItem(PASSCODE_KEY) || "";
}

function sbHeaders(extra = {}, overridePasscode = null) {
  const key = SUPABASE_ANON_KEY.trim();
  const passcode = overridePasscode !== null ? overridePasscode : getSavedPasscode();
  const headers = {
    apikey: key,
    "Content-Type": "application/json",
    ...extra,
  };
  if (passcode) {
    headers["x-client-info"] = `poopal:${passcode}`;
  }
  // Legacy anon JWT keys expect Authorization: Bearer; newer sb_publishable_ keys only use apikey
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function sbFetch(path, options = {}, overridePasscode = null) {
  const res = await fetch(sbUrl(path), {
    ...options,
    headers: sbHeaders(options.headers || {}, overridePasscode),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Supabase error (${res.status}): ${errText}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function checkSupabasePasscodeStatus(passcodeToTest = null) {
  // Calls verify_squad_passcode() if installed in Supabase.
  // Returns: "not_enabled" (if SQL not run yet), "valid", or "invalid"
  try {
    const res = await fetch(sbUrl("rpc/verify_squad_passcode"), {
      method: "POST",
      headers: sbHeaders({}, passcodeToTest),
      body: "{}",
    });
    if (res.status === 404) {
      return "not_enabled";
    }
    if (!res.ok) {
      return "invalid";
    }
    const ok = await res.json();
    return ok === true ? "valid" : "invalid";
  } catch {
    return "not_enabled";
  }
}

function showPasscodeModal(errorMsg = "") {
  const modal = $("#modal-passcode");
  const errEl = $("#passcode-error");
  if (errorMsg) {
    errEl.textContent = errorMsg;
    errEl.classList.remove("hidden");
  } else {
    errEl.classList.add("hidden");
  }
  modal.classList.remove("hidden");
  setTimeout(() => $("#passcode-input").focus(), 50);
}

function hidePasscodeModal() {
  $("#modal-passcode").classList.add("hidden");
  $("#passcode-input").value = "";
  $("#passcode-error").classList.add("hidden");
}

async function loadState() {
  if (HAS_SUPABASE) {
    const passStatus = await checkSupabasePasscodeStatus();
    if (passStatus === "invalid") {
      state.storageMode = "supabase";
      updateStorageBadge();
      showPasscodeModal(getSavedPasscode() ? "Passcode changed or invalid — please re-enter." : "");
      return;
    }
    if (passStatus === "valid") {
      $("#btn-lock-app").classList.remove("hidden");
    }

    try {
      const [friends, logs] = await Promise.all([
        sbFetch("friends?select=*&order=created_at.asc"),
        sbFetch("logs?select=*&order=timestamp.desc&limit=5000"),
      ]);
      state.storageMode = "supabase";
      state.friends = friends || [];
      state.logs = logs || [];
      if (!state.friends.length) {
        const starter = await createFriend({ name: "Me", emoji: "👑", color: "#FF6B6B" });
        state.friends = [starter];
      }
      updateStorageBadge();
      ensureActiveFriend();
      return;
    } catch (err) {
      console.error("Supabase connection failed, falling back:", err);
      showToast("⚠️ Couldn't reach Supabase — check config.js");
    }
  }

  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      state.storageMode = "sqlite";
      state.friends = data.friends || [];
      state.logs = data.logs || [];
      updateStorageBadge();
      ensureActiveFriend();
      return;
    }
  } catch {
    // Fallback to localStorage
  }

  state.storageMode = "local";
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      state.friends = parsed.friends || [];
      state.logs = parsed.logs || [];
    } catch {
      state.friends = [];
      state.logs = [];
    }
  }
  if (!state.friends.length) {
    state.friends = [
      {
        id: "friend-me",
        name: "Me",
        emoji: "👑",
        color: "#FF6B6B",
        created_at: new Date().toISOString(),
      },
    ];
    saveLocalState();
  }
  updateStorageBadge();
  ensureActiveFriend();
}

function saveLocalState() {
  localStorage.setItem(LS_KEY, JSON.stringify({ friends: state.friends, logs: state.logs }));
}

function updateStorageBadge() {
  const badge = $("#storage-badge");
  if (state.storageMode === "supabase") {
    badge.textContent = "☁️ Supabase Cloud Sync";
    badge.title = "Synced to your Supabase database (click to refresh)";
    badge.style.cursor = "pointer";
  } else if (state.storageMode === "sqlite") {
    badge.textContent = "🟢 Local Server Sync";
    badge.title = "Connected to PooPal Python + SQLite server";
  } else {
    badge.textContent = "💾 Local Browser Storage";
    badge.title = "Saved in this browser (configure docs/config.js for Supabase cloud sync)";
  }
}

function ensureActiveFriend() {
  const saved = localStorage.getItem("poopal_active_friend");
  if (saved && state.friends.some((f) => f.id === saved)) {
    state.activeFriendId = saved;
  } else if (state.friends.length) {
    state.activeFriendId = state.friends[0].id;
  }
}

async function createFriend({ name, emoji, color }) {
  if (state.storageMode === "supabase") {
    const newFriend = {
      id: `friend-${Math.random().toString(36).slice(2, 10)}`,
      name: name.slice(0, 40),
      emoji: emoji.slice(0, 8),
      color: color.slice(0, 20),
    };
    const [created] = await sbFetch("friends", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(newFriend),
    });
    state.friends.push(created);
    return created;
  }
  if (state.storageMode === "sqlite") {
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, emoji, color }),
    });
    if (!res.ok) throw new Error("Failed to add friend");
    const { friend } = await res.json();
    state.friends.push(friend);
    return friend;
  }
  const friend = {
    id: `friend-${Math.random().toString(36).slice(2, 10)}`,
    name,
    emoji,
    color,
    created_at: new Date().toISOString(),
  };
  state.friends.push(friend);
  saveLocalState();
  return friend;
}

async function updateFriend(id, { name, emoji, color }) {
  const clean = {
    name: name.slice(0, 40),
    emoji: emoji.slice(0, 8),
    color: color.slice(0, 20),
  };
  if (state.storageMode === "supabase") {
    const [updated] = await sbFetch(`friends?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(clean),
    });
    state.friends = state.friends.map((f) => (f.id === id ? updated : f));
    return updated;
  }
  if (state.storageMode === "sqlite") {
    const res = await fetch(`/api/friends/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean),
    });
    if (!res.ok) throw new Error("Failed to update friend");
    const { friend } = await res.json();
    state.friends = state.friends.map((f) => (f.id === id ? friend : f));
    return friend;
  }
  state.friends = state.friends.map((f) => (f.id === id ? { ...f, ...clean } : f));
  saveLocalState();
  return state.friends.find((f) => f.id === id);
}

async function deleteFriendById(id) {
  if (state.friends.length <= 1) {
    showToast("You need at least one profile!");
    return false;
  }
  if (state.storageMode === "supabase") {
    await sbFetch(`friends?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  } else if (state.storageMode === "sqlite") {
    const res = await fetch(`/api/friends/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete friend");
  }
  state.friends = state.friends.filter((f) => f.id !== id);
  state.logs = state.logs.filter((l) => l.friend_id !== id);
  if (state.activeFriendId === id) {
    state.activeFriendId = state.friends[0].id;
    localStorage.setItem("poopal_active_friend", state.activeFriendId);
  }
  if (state.storageMode === "local") saveLocalState();
  return true;
}

async function createLog(logData) {
  if (state.storageMode === "supabase") {
    const payload = {
      id: `log-${Math.random().toString(36).slice(2, 12)}`,
      friend_id: logData.friend_id,
      timestamp: logData.timestamp,
      location_name: (logData.location_name || "Home").slice(0, 80),
      location_category: (logData.location_category || "Home").slice(0, 40),
      latitude: logData.latitude ?? null,
      longitude: logData.longitude ?? null,
      rating: Number(logData.rating),
      consistency: Number(logData.consistency),
      note: (logData.note || "").slice(0, 240),
    };
    const [created] = await sbFetch("logs", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(payload),
    });
    state.logs.unshift(created);
    state.logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    return created;
  }
  if (state.storageMode === "sqlite") {
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logData),
    });
    if (!res.ok) throw new Error("Failed to save log");
    const { log } = await res.json();
    state.logs.unshift(log);
    return log;
  }
  const log = {
    id: `log-${Math.random().toString(36).slice(2, 12)}`,
    ...logData,
    created_at: new Date().toISOString(),
  };
  state.logs.unshift(log);
  state.logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  saveLocalState();
  return log;
}

async function deleteLogById(id) {
  if (state.storageMode === "supabase") {
    await sbFetch(`logs?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  } else if (state.storageMode === "sqlite") {
    const res = await fetch(`/api/logs/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete log");
  }
  state.logs = state.logs.filter((l) => l.id !== id);
  if (state.storageMode === "local") saveLocalState();
}

async function bulkReplaceData(friends, logs) {
  if (state.storageMode === "supabase") {
    // Delete existing rows then insert in batches
    await sbFetch("logs?id=not.is.null", { method: "DELETE" });
    await sbFetch("friends?id=not.is.null", { method: "DELETE" });
    if (friends.length) {
      await sbFetch("friends", {
        method: "POST",
        body: JSON.stringify(friends),
      });
    }
    for (let i = 0; i < logs.length; i += 200) {
      await sbFetch("logs", {
        method: "POST",
        body: JSON.stringify(logs.slice(i, i + 200)),
      });
    }
  } else if (state.storageMode === "sqlite") {
    const res = await fetch("/api/bulk-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ friends, logs, replace: true }),
    });
    if (!res.ok) throw new Error("Bulk import failed");
  }
  state.friends = friends;
  state.logs = logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  if (state.storageMode === "local") saveLocalState();
  ensureActiveFriend();
}

// =========================================================================
// RENDER: FRIENDS & LOG FORM
// =========================================================================
function getActiveFriend() {
  return state.friends.find((f) => f.id === state.activeFriendId) || state.friends[0];
}

function renderFriendChips() {
  const container = $("#friend-chips");
  container.innerHTML = state.friends
    .map((f) => {
      const isActive = f.id === state.activeFriendId;
      const style = isActive ? `background:${f.color}; border-color:${f.color};` : "";
      return `
        <button type="button" class="friend-chip ${isActive ? "active" : ""}" data-friend-id="${escapeHtml(f.id)}" style="${style}">
          <span>${escapeHtml(f.emoji)}</span>
          <span>${escapeHtml(f.name)}</span>
        </button>
      `;
    })
    .join("");

  container.querySelectorAll(".friend-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeFriendId = btn.dataset.friendId;
      localStorage.setItem("poopal_active_friend", state.activeFriendId);
      renderAll();
    });
  });

  const active = getActiveFriend();
  if (active) {
    $("#active-friend-name").textContent = `${active.emoji} ${active.name}`;
    $("#active-friend-name").style.color = active.color;
  }
}

function renderConsistencyPicker() {
  const grid = $("#consistency-grid");
  grid.innerHTML = CONSISTENCY_TYPES.map((c) => {
    const selected = state.selectedConsistency === c.type;
    const style = selected
      ? `border-color:${c.color}; background:${c.bg};`
      : "";
    return `
      <button type="button" class="consistency-card ${selected ? "selected" : ""}" data-type="${c.type}" style="${style}" role="radio" aria-checked="${selected}">
        ${c.svg}
        <span class="consistency-badge" style="background:${c.color};">${c.badge}</span>
        <span class="consistency-name">${c.name}</span>
        <span class="consistency-desc">${c.desc}</span>
      </button>
    `;
  }).join("");

  grid.querySelectorAll(".consistency-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedConsistency = Number(card.dataset.type);
      renderConsistencyPicker();
    });
  });
}

function renderRatingPicker() {
  const container = $("#rating-stars");
  container.innerHTML = [1, 2, 3, 4, 5]
    .map((val) => {
      const active = val <= state.selectedRating;
      return `
        <button type="button" class="star-btn ${active ? "active" : ""}" data-rating="${val}" aria-label="${val} stars">
          ⭐
        </button>
      `;
    })
    .join("");

  const meta = RATING_META[state.selectedRating];
  const caption = $("#rating-caption");
  caption.textContent = `${meta.emoji} ${state.selectedRating}/5 — ${meta.label}`;
  caption.style.color = meta.color;

  container.querySelectorAll(".star-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedRating = Number(btn.dataset.rating);
      renderRatingPicker();
    });
  });
}

function renderLocationPresets() {
  const container = $("#location-presets");
  const currentVal = $("#input-location").value.trim().toLowerCase();

  container.innerHTML = LOCATION_PRESETS.map((p) => {
    const isActive = currentVal === p.name.toLowerCase();
    return `
      <button type="button" class="preset-chip ${isActive ? "active" : ""}" data-place="${escapeHtml(p.name)}">
        ${p.emoji} ${p.name}
      </button>
    `;
  }).join("");

  container.querySelectorAll(".preset-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const place = btn.dataset.place;
      $("#input-location").value = place;
      state.selectedCategory = place;
      state.detectedCoords = null;
      $("#geo-status").textContent = "";
      renderLocationPresets();
    });
  });
}

function renderQuickStatsStrip() {
  const active = getActiveFriend();
  if (!active) return;
  const myLogs = state.logs.filter((l) => l.friend_id === active.id);
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();

  const yearLogs = myLogs.filter((l) => new Date(l.timestamp).getFullYear() === curYear);
  const monthLogs = yearLogs.filter((l) => new Date(l.timestamp).getMonth() === curMonth);
  const avg =
    yearLogs.length > 0
      ? (yearLogs.reduce((s, l) => s + Number(l.rating), 0) / yearLogs.length).toFixed(1)
      : "—";
  const streak = computeLongestStreak(myLogs);

  $("#quick-stats-strip").innerHTML = `
    <div class="mini-stat">
      <div class="mini-stat-icon" style="background:#FFF0EB;">📅</div>
      <div>
        <div class="mini-stat-val">${monthLogs.length}</div>
        <div class="mini-stat-lbl">${MONTH_NAMES[curMonth]} Poos</div>
      </div>
    </div>
    <div class="mini-stat">
      <div class="mini-stat-icon" style="background:#EAFBF0;">🏆</div>
      <div>
        <div class="mini-stat-val">${yearLogs.length}</div>
        <div class="mini-stat-lbl">${curYear} Total</div>
      </div>
    </div>
    <div class="mini-stat">
      <div class="mini-stat-icon" style="background:#FFF6DB;">⭐</div>
      <div>
        <div class="mini-stat-val">${avg}</div>
        <div class="mini-stat-lbl">${curYear} Avg Rating</div>
      </div>
    </div>
    <div class="mini-stat">
      <div class="mini-stat-icon" style="background:#F3EBFF;">🔥</div>
      <div>
        <div class="mini-stat-val">${streak}d</div>
        <div class="mini-stat-lbl">Best Daily Streak</div>
      </div>
    </div>
  `;
}

// =========================================================================
// AUTOMATIC GEOLOCATION
// =========================================================================
async function detectLocation() {
  const statusEl = $("#geo-status");
  const geoText = $("#geo-text");

  if (!("geolocation" in navigator)) {
    statusEl.textContent = "Geolocation isn't supported in this browser — type a place instead!";
    return;
  }

  geoText.textContent = "Finding...";
  statusEl.textContent = "📡 Detecting your location...";

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      state.detectedCoords = { latitude, longitude };
      let label = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;

      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16`,
          { headers: { Accept: "application/json" } }
        );
        if (resp.ok) {
          const data = await resp.json();
          const addr = data.address || {};
          const spot =
            data.name ||
            addr.amenity ||
            addr.building ||
            addr.neighbourhood ||
            addr.suburb ||
            addr.road;
          const city = addr.city || addr.town || addr.village || addr.municipality;
          if (spot && city && spot !== city) {
            label = `${spot}, ${city}`;
          } else if (city) {
            label = city;
          } else if (spot) {
            label = spot;
          }
        }
      } catch {
        // Offline or rate-limited — keep clean coordinates
      }

      $("#input-location").value = label;
      state.selectedCategory = "GPS";
      geoText.textContent = "Auto";
      statusEl.textContent = `✅ Locked in GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
      renderLocationPresets();
    },
    (err) => {
      geoText.textContent = "Auto";
      if (err.code === 1) {
        statusEl.textContent = "Location permission denied — pick a quick chip or type a spot!";
      } else {
        statusEl.textContent = "Couldn't get GPS signal — pick a quick chip or type a spot!";
      }
    },
    { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
  );
}

// =========================================================================
// ANALYTICS ENGINE
// =========================================================================
function computeLongestStreak(logs) {
  if (!logs.length) return 0;
  const days = Array.from(
    new Set(
      logs.map((l) => {
        const d = new Date(l.timestamp);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      })
    )
  ).sort();

  let best = 1;
  let cur = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1] + "T00:00:00");
    const curr = new Date(days[i] + "T00:00:00");
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return best;
}

function getFilteredLogsForOverview() {
  return state.logs.filter((l) => {
    if (state.scope === "me" && l.friend_id !== state.activeFriendId) return false;
    const d = new Date(l.timestamp);
    if (d.getFullYear() !== state.selectedYear) return false;
    if (state.period === "month" && d.getMonth() !== state.selectedMonth) return false;
    return true;
  });
}

function computeOverviewStats(logs) {
  const total = logs.length;
  const avgRating = total ? logs.reduce((s, l) => s + Number(l.rating), 0) / total : 0;
  const idealCount = logs.filter((l) => Number(l.consistency) === 3 || Number(l.consistency) === 4).length;
  const goldenRatio = total ? Math.round((idealCount / total) * 100) : 0;
  const streak = computeLongestStreak(logs);

  // By Month (0..11)
  const months = Array.from({ length: 12 }, (_, m) => ({
    month: m,
    label: MONTH_SHORT[m],
    fullLabel: MONTH_NAMES[m],
    count: 0,
    ratingSum: 0,
    avgRating: 0,
  }));

  // By Day (YYYY-MM-DD)
  const byDayMap = new Map();
  // By Location
  const byLocMap = new Map();
  // By Consistency (1..7)
  const consCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  // By Weekday (0..6)
  const weekdays = WEEKDAY_NAMES.map((name, idx) => ({
    idx,
    name,
    count: 0,
    ratingSum: 0,
    avgRating: 0,
  }));
  // By Time of Day
  const hourBuckets = [
    { label: "Morning", range: "5am – 11am", emoji: "🌅", count: 0 },
    { label: "Midday", range: "12pm – 4pm", emoji: "☀️", count: 0 },
    { label: "Evening", range: "5pm – 9pm", emoji: "🌆", count: 0 },
    { label: "Late Night", range: "10pm – 4am", emoji: "🌙", count: 0 },
  ];

  for (const l of logs) {
    const d = new Date(l.timestamp);
    const m = d.getMonth();
    const r = Number(l.rating);
    const c = Number(l.consistency);

    months[m].count++;
    months[m].ratingSum += r;

    const dayKey = `${d.getFullYear()}-${String(m + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!byDayMap.has(dayKey)) {
      byDayMap.set(dayKey, { dateKey: dayKey, date: d, count: 0, ratingSum: 0 });
    }
    const dayObj = byDayMap.get(dayKey);
    dayObj.count++;
    dayObj.ratingSum += r;

    const locName = (l.location_name || "Unknown").trim();
    const locKey = locName.toLowerCase();
    if (!byLocMap.has(locKey)) {
      byLocMap.set(locKey, {
        name: locName,
        emoji: getLocationEmoji(locName, l.location_category),
        count: 0,
        ratingSum: 0,
      });
    }
    const locObj = byLocMap.get(locKey);
    locObj.count++;
    locObj.ratingSum += r;

    if (consCounts[c] !== undefined) consCounts[c]++;

    const wd = d.getDay();
    weekdays[wd].count++;
    weekdays[wd].ratingSum += r;

    const hr = d.getHours();
    if (hr >= 5 && hr <= 11) hourBuckets[0].count++;
    else if (hr >= 12 && hr <= 16) hourBuckets[1].count++;
    else if (hr >= 17 && hr <= 21) hourBuckets[2].count++;
    else hourBuckets[3].count++;
  }

  months.forEach((m) => {
    m.avgRating = m.count ? m.ratingSum / m.count : 0;
  });
  weekdays.forEach((w) => {
    w.avgRating = w.count ? w.ratingSum / w.count : 0;
  });

  const activeMonths = months.filter((m) => m.count > 0);
  const topMonth = activeMonths.length
    ? activeMonths.reduce((a, b) => (b.count > a.count ? b : a))
    : null;
  const bestMonth = activeMonths.length
    ? activeMonths.reduce((a, b) => (b.avgRating > a.avgRating ? b : a))
    : null;
  const worstMonth = activeMonths.length
    ? activeMonths.reduce((a, b) => (b.avgRating < a.avgRating ? b : a))
    : null;
  const quietestMonth = activeMonths.length
    ? activeMonths.reduce((a, b) => (b.count < a.count ? b : a))
    : null;

  const daysArr = Array.from(byDayMap.values()).map((d) => ({
    ...d,
    avgRating: d.ratingSum / d.count,
  }));
  const topDay = daysArr.length
    ? daysArr.reduce((a, b) => (b.count > a.count ? b : a))
    : null;
  const bestDay = daysArr.length
    ? daysArr.reduce((a, b) =>
        b.avgRating > a.avgRating || (b.avgRating === a.avgRating && b.count > a.count) ? b : a
      )
    : null;

  const locations = Array.from(byLocMap.values())
    .map((l) => ({ ...l, avgRating: l.ratingSum / l.count }))
    .sort((a, b) => b.count - a.count);

  let signatureType = 4;
  let maxCons = -1;
  for (const [k, v] of Object.entries(consCounts)) {
    if (v > maxCons) {
      maxCons = v;
      signatureType = Number(k);
    }
  }

  // Daily breakdown for Month view
  const daysInSelectedMonth = new Date(state.selectedYear, state.selectedMonth + 1, 0).getDate();
  const dailySeries = Array.from({ length: daysInSelectedMonth }, (_, i) => {
    const dayNum = i + 1;
    const key = `${state.selectedYear}-${String(state.selectedMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const entry = byDayMap.get(key);
    return {
      label: String(dayNum),
      fullLabel: `${MONTH_NAMES[state.selectedMonth]} ${dayNum}, ${state.selectedYear}`,
      count: entry ? entry.count : 0,
      avgRating: entry ? entry.ratingSum / entry.count : 0,
    };
  });

  // Squad breakdown (always computed for the selected year/month across all friends)
  const squadLogs = state.logs.filter((l) => {
    const d = new Date(l.timestamp);
    if (d.getFullYear() !== state.selectedYear) return false;
    if (state.period === "month" && d.getMonth() !== state.selectedMonth) return false;
    return true;
  });

  const squadRows = state.friends
    .map((friend) => {
      const fLogs = squadLogs.filter((l) => l.friend_id === friend.id);
      const count = fLogs.length;
      const avg = count ? fLogs.reduce((s, l) => s + Number(l.rating), 0) / count : 0;
      const locCounts = {};
      const cCounts = {};
      fLogs.forEach((l) => {
        locCounts[l.location_name] = (locCounts[l.location_name] || 0) + 1;
        cCounts[l.consistency] = (cCounts[l.consistency] || 0) + 1;
      });
      const favLocation = Object.entries(locCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
      const topConsistency = Object.entries(cCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      return { friend, count, avgRating: avg, favLocation, topConsistency };
    })
    .sort((a, b) => b.count - a.count);

  return {
    total,
    avgRating,
    goldenRatio,
    streak,
    months,
    dailySeries,
    topMonth,
    bestMonth,
    worstMonth,
    quietestMonth,
    topDay,
    bestDay,
    locations,
    consCounts,
    signatureType,
    weekdays,
    hourBuckets,
    squadRows,
    uniqueDaysCount: byDayMap.size,
  };
}

function formatShortDate(dateKey) {
  const d = new Date(dateKey + "T12:00:00");
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// =========================================================================
// RENDER: OVERVIEW & WRAPPED
// =========================================================================
function populateYearMonthSelectors() {
  const yearsSet = new Set([new Date().getFullYear()]);
  state.logs.forEach((l) => {
    const y = new Date(l.timestamp).getFullYear();
    if (!Number.isNaN(y)) yearsSet.add(y);
  });
  const years = Array.from(yearsSet).sort((a, b) => b - a);
  if (!years.includes(state.selectedYear)) {
    state.selectedYear = years[0];
  }

  const yearSel = $("#select-year");
  yearSel.innerHTML = years
    .map((y) => `<option value="${y}" ${y === state.selectedYear ? "selected" : ""}>${y}</option>`)
    .join("");

  const monthSel = $("#select-month");
  monthSel.innerHTML = MONTH_NAMES.map(
    (m, i) => `<option value="${i}" ${i === state.selectedMonth ? "selected" : ""}>${m}</option>`
  ).join("");
  monthSel.classList.toggle("hidden", state.period !== "month");
}

function renderOverview() {
  populateYearMonthSelectors();
  const logs = getFilteredLogsForOverview();
  const emptyEl = $("#overview-empty");
  const contentEl = $("#overview-content");

  if (!logs.length) {
    emptyEl.classList.remove("hidden");
    contentEl.classList.add("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  contentEl.classList.remove("hidden");

  const stats = computeOverviewStats(logs);
  const sig = getConsistencyInfo(stats.signatureType);

  // 1. Hero KPIs
  $("#kpi-grid").innerHTML = `
    <div class="kpi-card" style="background:linear-gradient(135deg, #FF6B6B, #FF8E53);">
      <div class="kpi-label">Total Poos</div>
      <div class="kpi-value">${stats.total}</div>
      <div class="kpi-sub">Across ${stats.uniqueDaysCount} active days</div>
    </div>
    <div class="kpi-card" style="background:linear-gradient(135deg, #845EC2, #D65DB1);">
      <div class="kpi-label">Average Rating</div>
      <div class="kpi-value">${stats.avgRating.toFixed(2)} ★</div>
      <div class="kpi-sub">${RATING_META[Math.round(stats.avgRating)]?.label || "Solid!"}</div>
    </div>
    <div class="kpi-card" style="background:linear-gradient(135deg, #2ECC71, #1ABC9C);">
      <div class="kpi-label">Golden Ratio</div>
      <div class="kpi-value">${stats.goldenRatio}%</div>
      <div class="kpi-sub">Ideal Type 3 &amp; 4 consistency</div>
    </div>
    <div class="kpi-card" style="background:linear-gradient(135deg, #3B82F6, #00C9A7);">
      <div class="kpi-label">Longest Streak</div>
      <div class="kpi-value">${stats.streak} days</div>
      <div class="kpi-sub">Signature: ${sig.shortName}</div>
    </div>
  `;

  // 2. Superlative Highlight Cards
  const highlights = [];
  if (state.period === "year" && stats.topMonth) {
    highlights.push({
      tag: "Top Month (Most)",
      emoji: "🚀",
      tagBg: "#FFE8E8",
      tagColor: "#D63031",
      main: stats.topMonth.fullLabel,
      detail: `${stats.topMonth.count} poos · avg ★ ${stats.topMonth.avgRating.toFixed(1)}`,
    });
    highlights.push({
      tag: "Best Month (Rating)",
      emoji: "🌟",
      tagBg: "#E8FFF1",
      tagColor: "#1E8449",
      main: stats.bestMonth.fullLabel,
      detail: `★ ${stats.bestMonth.avgRating.toFixed(2)} avg across ${stats.bestMonth.count} poos`,
    });
    highlights.push({
      tag: "Worst Month",
      emoji: "🌧️",
      tagBg: "#F3EBFF",
      tagColor: "#6C3483",
      main: stats.worstMonth.fullLabel,
      detail: `★ ${stats.worstMonth.avgRating.toFixed(2)} avg · Quietest: ${stats.quietestMonth.fullLabel} (${stats.quietestMonth.count})`,
    });
  }

  if (stats.topDay) {
    highlights.push({
      tag: "Top Day (Most)",
      emoji: "🔥",
      tagBg: "#FFF3D6",
      tagColor: "#B7791F",
      main: formatShortDate(stats.topDay.dateKey),
      detail: `${stats.topDay.count} poo${stats.topDay.count === 1 ? "" : "s"} in one day!`,
    });
  }

  if (stats.bestDay) {
    highlights.push({
      tag: "Best Rated Day",
      emoji: "👑",
      tagBg: "#E6F7FF",
      tagColor: "#1D6FA5",
      main: formatShortDate(stats.bestDay.dateKey),
      detail: `★ ${stats.bestDay.avgRating.toFixed(1)}/5 (${stats.bestDay.count} logged)`,
    });
  }

  if (stats.locations.length) {
    const fav = stats.locations[0];
    highlights.push({
      tag: "Favorite Throne",
      emoji: fav.emoji,
      tagBg: "#FFEBF5",
      tagColor: "#B83280",
      main: fav.name,
      detail: `${fav.count} visits (${Math.round((fav.count / stats.total) * 100)}%) · ★ ${fav.avgRating.toFixed(1)}`,
    });
  }

  $("#highlights-grid").innerHTML = highlights
    .map(
      (h) => `
      <div class="highlight-card">
        <div class="highlight-top">
          <span class="highlight-tag" style="background:${h.tagBg}; color:${h.tagColor};">${escapeHtml(h.tag)}</span>
          <span class="highlight-emoji">${h.emoji}</span>
        </div>
        <div class="highlight-main">${escapeHtml(h.main)}</div>
        <div class="highlight-detail">${escapeHtml(h.detail)}</div>
      </div>
    `
    )
    .join("");

  // 3. Primary Chart (Monthly in Year mode, Daily in Month mode)
  if (state.period === "year") {
    $("#primary-chart-title").textContent = `📅 Poos by Month (${state.selectedYear})`;
    $("#primary-chart-sub").textContent = "Hover any bar for exact count & average rating";
    renderPrimaryBarChart($("#primary-chart"), stats.months, {
      topIndex: stats.topMonth ? stats.topMonth.month : -1,
    });
  } else {
    $("#primary-chart-title").textContent = `📅 Daily Poos — ${MONTH_NAMES[state.selectedMonth]} ${state.selectedYear}`;
    $("#primary-chart-sub").textContent = "Every day of the month at a glance";
    let topDayIdx = -1;
    let maxD = 0;
    stats.dailySeries.forEach((d, idx) => {
      if (d.count > maxD) {
        maxD = d.count;
        topDayIdx = idx;
      }
    });
    renderPrimaryBarChart($("#primary-chart"), stats.dailySeries, { topIndex: topDayIdx });
  }

  // 4. Locations, Consistency, Weekday, Hours
  renderLocationsChart($("#locations-chart"), stats.locations);
  renderConsistencyChart($("#consistency-chart"), stats.consCounts, stats.total);
  renderWeekdayChart($("#weekday-chart"), stats.weekdays);
  renderHourBucketsChart($("#hour-chart"), stats.hourBuckets);

  // 5. Squad Leaderboard
  const squadCard = $("#squad-card");
  if (state.friends.length > 1) {
    squadCard.classList.remove("hidden");
    renderSquadLeaderboard($("#squad-leaderboard"), stats.squadRows);
  } else {
    squadCard.classList.add("hidden");
  }
}

// =========================================================================
// YEAR / MONTH WRAPPED STORY MODAL
// =========================================================================
function openWrappedStory() {
  const logs = getFilteredLogsForOverview();
  if (!logs.length) {
    showToast("Log some poos (or load sample data) first!");
    return;
  }

  const stats = computeOverviewStats(logs);
  const active = getActiveFriend();
  const who = state.scope === "all" ? "The Whole Squad" : `${active.emoji} ${active.name}`;
  const periodTitle =
    state.period === "year"
      ? `${state.selectedYear} Wrapped`
      : `${MONTH_NAMES[state.selectedMonth]} ${state.selectedYear} Wrapped`;
  const sig = getConsistencyInfo(stats.signatureType);
  const favLoc = stats.locations[0];
  const peakHour = [...stats.hourBuckets].sort((a, b) => b.count - a.count)[0];

  const slides = [
    {
      bg: "linear-gradient(155deg, #845EC2, #D65DB1, #FF6F91)",
      kicker: periodTitle,
      big: `${stats.total}`,
      title: `Total Poos for ${who}!`,
      desc: `That's an average rating of ★ ${stats.avgRating.toFixed(2)}/5 across ${stats.uniqueDaysCount} active days.`,
    },
    ...(state.period === "year" && stats.topMonth
      ? [
          {
            bg: "linear-gradient(155deg, #FF6B6B, #FF8E53, #FFD166)",
            kicker: "Peak Performance",
            big: stats.topMonth.fullLabel,
            title: "Was Your Top Month! 🚀",
            desc: `You logged ${stats.topMonth.count} poos in ${stats.topMonth.fullLabel}. Meanwhile, ${stats.bestMonth.fullLabel} had the highest rating (★ ${stats.bestMonth.avgRating.toFixed(2)}) and ${stats.worstMonth.fullLabel} was the roughest (★ ${stats.worstMonth.avgRating.toFixed(2)}).`,
          },
        ]
      : []),
    {
      bg: "linear-gradient(155deg, #11998E, #38EF7D)",
      kicker: "Record Day",
      big: `${stats.topDay.count}×`,
      title: formatShortDate(stats.topDay.dateKey),
      desc: `Your busiest single day! Your best-rated day was ${formatShortDate(stats.bestDay.dateKey)} with ★ ${stats.bestDay.avgRating.toFixed(1)}/5.`,
    },
    {
      bg: "linear-gradient(155deg, #3B82F6, #845EC2)",
      kicker: "Favorite Throne",
      big: favLoc ? favLoc.emoji : "📍",
      title: favLoc ? favLoc.name : "Everywhere",
      desc: favLoc
        ? `You visited ${favLoc.name} ${favLoc.count} times (${Math.round((favLoc.count / stats.total) * 100)}% of all poos) with an average rating of ★ ${favLoc.avgRating.toFixed(1)}.`
        : "You explored many places!",
    },
    {
      bg: "linear-gradient(155deg, #F7971E, #FFD200)",
      kicker: "Your Signature Buddy",
      svg: sig.svg,
      title: `${sig.name} (${sig.badge})`,
      desc: `Your #1 most common consistency! Your Golden Ratio (ideal Types 3 & 4) was ${stats.goldenRatio}%.`,
    },
    {
      bg: "linear-gradient(155deg, #EC4899, #845EC2)",
      kicker: "Peak Poo Vibe",
      big: peakHour.emoji,
      title: `${peakHour.label} Champion`,
      desc: `Most visits happened in the ${peakHour.label.toLowerCase()} (${peakHour.range}) with ${peakHour.count} poos. Longest daily streak: ${stats.streak} days! 🔥`,
    },
  ];

  state.wrappedSlides = slides;
  state.wrappedIndex = 0;
  renderWrappedSlide();
  $("#modal-wrapped").classList.remove("hidden");
}

function renderWrappedSlide() {
  const slide = state.wrappedSlides[state.wrappedIndex];
  const total = state.wrappedSlides.length;

  $(".wrapped-modal").style.background = slide.bg;
  $("#wrapped-progress").innerHTML = state.wrappedSlides
    .map((_, i) => `<div class="wrapped-bar ${i <= state.wrappedIndex ? "done" : ""}"></div>`)
    .join("");

  $("#wrapped-slide").innerHTML = `
    <span class="wrapped-kicker">${escapeHtml(slide.kicker)}</span>
    ${slide.svg ? `<div class="wrapped-svg-box">${slide.svg}</div>` : `<div class="wrapped-big">${escapeHtml(slide.big)}</div>`}
    <div class="wrapped-title">${escapeHtml(slide.title)}</div>
    <p class="wrapped-desc">${escapeHtml(slide.desc)}</p>
  `;

  $("#wrapped-counter").textContent = `${state.wrappedIndex + 1} / ${total}`;
  $("#btn-wrapped-prev").style.visibility = state.wrappedIndex === 0 ? "hidden" : "visible";
  $("#btn-wrapped-next").textContent = state.wrappedIndex === total - 1 ? "Done 🎉" : "Next →";
}

// =========================================================================
// RENDER: HISTORY
// =========================================================================
function renderHistory() {
  const filterSel = $("#history-filter-friend");
  const prevVal = filterSel.value || "all";
  filterSel.innerHTML =
    `<option value="all">All Friends</option>` +
    state.friends
      .map(
        (f) =>
          `<option value="${escapeHtml(f.id)}" ${prevVal === f.id ? "selected" : ""}>${escapeHtml(f.emoji)} ${escapeHtml(f.name)}</option>`
      )
      .join("");

  const friendFilter = filterSel.value;
  const query = $("#history-search").value.trim().toLowerCase();

  const filtered = state.logs.filter((l) => {
    if (friendFilter !== "all" && l.friend_id !== friendFilter) return false;
    if (query) {
      const hay = `${l.location_name} ${l.note || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const list = $("#history-list");
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-emoji">🔍</div><p class="muted">No matching poo logs found.</p></div>`;
    return;
  }

  const friendMap = new Map(state.friends.map((f) => [f.id, f]));

  list.innerHTML = filtered
    .slice(0, 150)
    .map((l) => {
      const cons = getConsistencyInfo(l.consistency);
      const friend = friendMap.get(l.friend_id) || { name: "Unknown", emoji: "👤", color: "#999" };
      const dt = new Date(l.timestamp);
      const dateStr = dt.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const locEmoji = getLocationEmoji(l.location_name, l.location_category);

      return `
        <div class="history-item">
          <div class="history-svg" style="background:${cons.bg};">${cons.svg}</div>
          <div class="history-main">
            <div class="history-top">
              <span class="history-title">${escapeHtml(cons.name)}</span>
              <span class="friend-tag" style="background:${friend.color};">${escapeHtml(friend.emoji)} ${escapeHtml(friend.name)}</span>
            </div>
            <div class="history-meta">${locEmoji} ${escapeHtml(l.location_name)} · 🕒 ${escapeHtml(dateStr)}</div>
            ${l.note ? `<div class="history-note">${escapeHtml(l.note)}</div>` : ""}
          </div>
          <div class="history-right">
            <span class="rating-pill">⭐ ${l.rating}/5</span>
            <button type="button" class="btn-delete" data-del-id="${escapeHtml(l.id)}" title="Delete log">🗑️</button>
          </div>
        </div>
      `;
    })
    .join("");

  list.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteLogById(btn.dataset.delId);
      showToast("Log removed");
      renderAll();
    });
  });
}

// =========================================================================
// SAMPLE YEAR GENERATOR (for instant exploration!)
// =========================================================================
async function loadSampleYearData() {
  const year = new Date().getFullYear();
  const demoFriends = [
    { id: "friend-me", name: "Alex", emoji: "👑", color: "#FF6B6B", created_at: `${year}-01-01T08:00:00` },
    { id: "friend-maya", name: "Maya", emoji: "🦄", color: "#845EC2", created_at: `${year}-01-01T08:01:00` },
    { id: "friend-sam", name: "Sam", emoji: "🐸", color: "#00C9A7", created_at: `${year}-01-01T08:02:00` },
  ];

  const places = [
    { name: "Home", cat: "Home", weight: 52 },
    { name: "Work", cat: "Work", weight: 22 },
    { name: "Favorite Cafe", cat: "Restaurant", weight: 8 },
    { name: "Friend's Place", cat: "Friend's Place", weight: 7 },
    { name: "Airport Lounge", cat: "Travel", weight: 5 },
    { name: "Gym", cat: "Outdoors", weight: 6 },
  ];
  const notes = ["", "", "", "After coffee ☕", "Peaceful scroll 📱", "Speedrun ⚡", "Spicy tacos 🌶️", "Morning routine ☀️"];

  // Weighted random helper
  const pickWeighted = (arr) => {
    const totalW = arr.reduce((s, x) => s + x.weight, 0);
    let r = Math.random() * totalW;
    for (const item of arr) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return arr[0];
  };

  const consWeights = [
    { type: 1, weight: 6 },
    { type: 2, weight: 10 },
    { type: 3, weight: 24 },
    { type: 4, weight: 36 },
    { type: 5, weight: 12 },
    { type: 6, weight: 8 },
    { type: 7, weight: 4 },
  ];

  const demoLogs = [];
  let seq = 1;

  for (const friend of demoFriends) {
    const monthlyBase = friend.id === "friend-me" ? 26 : friend.id === "friend-maya" ? 23 : 20;
    for (let m = 0; m < 12; m++) {
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      // Make July & October lively, February quieter, November rougher for fun variety
      const monthMod = m === 6 ? 10 : m === 9 ? 7 : m === 1 ? -6 : 0;
      const count = Math.max(8, monthlyBase + monthMod + Math.floor(Math.random() * 6 - 2));

      for (let i = 0; i < count; i++) {
        const day = 1 + Math.floor(Math.random() * daysInMonth);
        const hour = Math.random() < 0.55 ? 7 + Math.floor(Math.random() * 4) : 12 + Math.floor(Math.random() * 11);
        const min = Math.floor(Math.random() * 60);
        const pad = (n) => String(n).padStart(2, "0");
        const ts = `${year}-${pad(m + 1)}-${pad(day)}T${pad(hour)}:${pad(min)}`;

        const place = pickWeighted(places);
        const cons = pickWeighted(consWeights).type;
        let rating = cons === 4 ? 5 : cons === 3 ? 4 : cons === 7 || cons === 1 ? 2 : 3;
        if (m === 10 && Math.random() < 0.5) rating = Math.max(1, rating - 1);
        if (m === 6 && Math.random() < 0.4) rating = Math.min(5, rating + 1);
        rating = Math.min(5, Math.max(1, rating + (Math.random() < 0.25 ? (Math.random() < 0.5 ? -1 : 1) : 0)));

        demoLogs.push({
          id: `demo-${seq++}`,
          friend_id: friend.id,
          timestamp: ts,
          location_name: place.name,
          location_category: place.cat,
          latitude: null,
          longitude: null,
          rating,
          consistency: cons,
          note: notes[Math.floor(Math.random() * notes.length)],
          created_at: ts,
        });
      }
    }
  }

  await bulkReplaceData(demoFriends, demoLogs);
  state.activeFriendId = demoFriends[0].id;
  state.selectedYear = year;
  renderAll();
  showToast(`🎉 Loaded ${demoLogs.length} sample poos across ${year}!`);
}

// =========================================================================
// ADD FRIEND MODAL
// =========================================================================
function renderFriendModalPickers() {
  const emojiRow = $("#friend-emoji-picker");
  emojiRow.innerHTML = FRIEND_EMOJIS.map(
    (e) =>
      `<button type="button" class="emoji-opt ${state.newFriendEmoji === e ? "selected" : ""}" data-emoji="${e}">${e}</button>`
  ).join("");
  emojiRow.querySelectorAll(".emoji-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.newFriendEmoji = btn.dataset.emoji;
      renderFriendModalPickers();
    });
  });

  const colorRow = $("#friend-color-picker");
  colorRow.innerHTML = FRIEND_COLORS.map(
    (c) =>
      `<button type="button" class="color-opt ${state.newFriendColor === c ? "selected" : ""}" data-color="${c}" style="background:${c};" aria-label="${c}"></button>`
  ).join("");
  colorRow.querySelectorAll(".color-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.newFriendColor = btn.dataset.color;
      renderFriendModalPickers();
    });
  });
}

// =========================================================================
// NAVIGATION & EVENTS
// =========================================================================
async function switchTab(tabName) {
  document.querySelectorAll(".nav-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  if ((tabName === "overview" || tabName === "history") && state.storageMode === "supabase") {
    await loadState();
    renderFriendChips();
  }
  if (tabName === "overview") renderOverview();
  if (tabName === "history") renderHistory();
}

function renderAll() {
  renderFriendChips();
  renderConsistencyPicker();
  renderRatingPicker();
  renderLocationPresets();
  renderQuickStatsStrip();
  renderOverview();
  renderHistory();
}

function bindEvents() {
  // Passcode unlock form
  $("#passcode-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = $("#passcode-input").value.trim();
    if (!entered) return;
    const btn = $("#btn-unlock-passcode");
    btn.textContent = "Checking...";
    btn.disabled = true;

    const status = await checkSupabasePasscodeStatus(entered);
    btn.textContent = "🔓 Unlock PooPal";
    btn.disabled = false;

    if (status === "valid") {
      localStorage.setItem(PASSCODE_KEY, entered);
      hidePasscodeModal();
      await loadState();
      renderAll();
      showToast("🔓 Welcome to the squad!");
    } else {
      showPasscodeModal("❌ Wrong passcode — try again!");
    }
  });

  // Lock button in footer
  $("#btn-lock-app").addEventListener("click", () => {
    localStorage.removeItem(PASSCODE_KEY);
    state.friends = [];
    state.logs = [];
    renderAll();
    showPasscodeModal();
  });

  // Click storage badge to manually refresh from cloud
  $("#storage-badge").addEventListener("click", async () => {
    if (state.storageMode === "supabase" || state.storageMode === "sqlite") {
      await loadState();
      renderAll();
      showToast("🔄 Synced latest logs!");
    }
  });

  // Navigation tabs
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchTab(tab.dataset.tab));
  });

  // Now button
  $("#btn-now").addEventListener("click", () => {
    $("#input-datetime").value = formatLocalDatetimeInput(new Date());
  });

  // Location input sync with presets
  $("#input-location").addEventListener("input", () => {
    state.selectedCategory = "Custom";
    renderLocationPresets();
  });

  // Auto GPS button
  $("#btn-geo").addEventListener("click", detectLocation);

  // Quick notes
  document.querySelectorAll(".chip-mini").forEach((chip) => {
    chip.addEventListener("click", () => {
      const input = $("#input-note");
      const text = chip.dataset.note;
      input.value = input.value ? `${input.value} · ${text}` : text;
    });
  });

  // Submit Poo Log
  $("#poo-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const active = getActiveFriend();
    if (!active) return;

    const timestamp = $("#input-datetime").value || formatLocalDatetimeInput(new Date());
    const location_name = $("#input-location").value.trim() || "Home";
    const note = $("#input-note").value.trim();

    await createLog({
      friend_id: active.id,
      timestamp,
      location_name,
      location_category: state.selectedCategory,
      latitude: state.detectedCoords?.latitude ?? null,
      longitude: state.detectedCoords?.longitude ?? null,
      rating: state.selectedRating,
      consistency: state.selectedConsistency,
      note,
    });

    $("#input-note").value = "";
    $("#input-datetime").value = formatLocalDatetimeInput(new Date());
    state.selectedYear = new Date(timestamp).getFullYear();
    renderAll();
    showToast(`🎉 Logged ${getConsistencyInfo(state.selectedConsistency).name} for ${active.name}!`);
  });

  // Overview toggles
  $("#scope-toggle").querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.scope = btn.dataset.scope;
      $("#scope-toggle").querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderOverview();
    });
  });

  $("#period-toggle").querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.period;
      $("#period-toggle").querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderOverview();
    });
  });

  $("#select-year").addEventListener("change", (e) => {
    state.selectedYear = Number(e.target.value);
    renderOverview();
  });

  $("#select-month").addEventListener("change", (e) => {
    state.selectedMonth = Number(e.target.value);
    renderOverview();
  });

  // Empty state buttons
  $("#btn-empty-log").addEventListener("click", () => switchTab("log"));
  $("#btn-empty-demo").addEventListener("click", loadSampleYearData);

  // Wrapped modal
  $("#btn-launch-wrapped").addEventListener("click", openWrappedStory);
  $("#btn-close-wrapped").addEventListener("click", () => $("#modal-wrapped").classList.add("hidden"));
  $("#btn-wrapped-prev").addEventListener("click", () => {
    if (state.wrappedIndex > 0) {
      state.wrappedIndex--;
      renderWrappedSlide();
    }
  });
  $("#btn-wrapped-next").addEventListener("click", () => {
    if (state.wrappedIndex < state.wrappedSlides.length - 1) {
      state.wrappedIndex++;
      renderWrappedSlide();
    } else {
      $("#modal-wrapped").classList.add("hidden");
    }
  });

  // Add / Edit Friend modal
  const closeFriendModal = () => $("#modal-friend").classList.add("hidden");

  $("#btn-open-add-friend").addEventListener("click", () => {
    state.editingFriendId = null;
    state.newFriendEmoji = FRIEND_EMOJIS[state.friends.length % FRIEND_EMOJIS.length];
    state.newFriendColor = FRIEND_COLORS[state.friends.length % FRIEND_COLORS.length];
    $("#modal-friend-title").textContent = "Add a Friend 👯";
    $("#btn-save-friend").textContent = "Add Friend";
    $("#btn-delete-friend").classList.add("hidden");
    renderFriendModalPickers();
    $("#friend-name-input").value = "";
    $("#modal-friend").classList.remove("hidden");
    $("#friend-name-input").focus();
  });

  $("#btn-open-edit-friend").addEventListener("click", () => {
    const active = getActiveFriend();
    if (!active) return;
    state.editingFriendId = active.id;
    state.newFriendEmoji = active.emoji;
    state.newFriendColor = active.color;
    $("#modal-friend-title").textContent = `Edit Profile ✏️`;
    $("#btn-save-friend").textContent = "Save Changes";
    $("#btn-delete-friend").classList.toggle("hidden", state.friends.length <= 1);
    renderFriendModalPickers();
    $("#friend-name-input").value = active.name;
    $("#modal-friend").classList.remove("hidden");
    $("#friend-name-input").focus();
  });

  $("#btn-delete-friend").addEventListener("click", async () => {
    const target = state.friends.find((f) => f.id === state.editingFriendId);
    if (!target) return;
    const ok = confirm(
      `Delete "${target.name}" and all of their logged poos? This cannot be undone.`
    );
    if (!ok) return;
    const deleted = await deleteFriendById(target.id);
    if (deleted) {
      closeFriendModal();
      renderAll();
      showToast(`🗑️ Deleted ${target.name}`);
    }
  });

  $("#btn-close-friend-modal").addEventListener("click", closeFriendModal);
  $("#btn-cancel-friend").addEventListener("click", closeFriendModal);
  $("#friend-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#friend-name-input").value.trim();
    if (!name) return;

    if (state.editingFriendId) {
      const updated = await updateFriend(state.editingFriendId, {
        name,
        emoji: state.newFriendEmoji,
        color: state.newFriendColor,
      });
      closeFriendModal();
      renderAll();
      showToast(`✨ Updated ${updated.emoji} ${updated.name}!`);
    } else {
      const friend = await createFriend({
        name,
        emoji: state.newFriendEmoji,
        color: state.newFriendColor,
      });
      state.activeFriendId = friend.id;
      localStorage.setItem("poopal_active_friend", friend.id);
      closeFriendModal();
      renderAll();
      showToast(`👯 Welcome to the squad, ${friend.emoji} ${friend.name}!`);
    }
  });

  // History filters
  $("#history-filter-friend").addEventListener("change", renderHistory);
  $("#history-search").addEventListener("input", renderHistory);

  // Footer utilities
  $("#btn-load-demo").addEventListener("click", async () => {
    await loadSampleYearData();
    switchTab("overview");
  });

  $("#btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ friends: state.friends, logs: state.logs }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poopal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("⬇️ Backup downloaded!");
  });

  $("#input-import").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.friends) || !Array.isArray(parsed.logs)) {
        throw new Error("Invalid backup file");
      }
      await bulkReplaceData(parsed.friends, parsed.logs);
      renderAll();
      showToast(`⬆️ Imported ${parsed.logs.length} logs!`);
    } catch {
      showToast("❌ Could not read backup file");
    }
    e.target.value = "";
  });

  $("#btn-clear-all").addEventListener("click", async () => {
    if (!confirm("Reset all friends and poo logs? This cannot be undone.")) return;
    const defaultFriend = {
      id: "friend-me",
      name: "Me",
      emoji: "👑",
      color: "#FF6B6B",
      created_at: new Date().toISOString(),
    };
    await bulkReplaceData([defaultFriend], []);
    state.activeFriendId = defaultFriend.id;
    renderAll();
    showToast("🗑️ All data cleared");
  });
}

// =========================================================================
// BOOT
// =========================================================================
async function init() {
  $("#input-datetime").value = formatLocalDatetimeInput(new Date());
  bindEvents();
  await loadState();
  renderAll();
}

init();
