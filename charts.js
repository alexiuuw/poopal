// Colorful responsive chart renderers for PooPal
import { CONSISTENCY_TYPES, getConsistencyInfo } from "./illustrations.js";

const MONTH_COLORS = [
  "#FF6B6B", "#FF8E53", "#F9A826", "#2ECC71",
  "#1ABC9C", "#3498DB", "#5B86E5", "#845EC2",
  "#D65DB1", "#FF6F91", "#F39C12", "#00C9A7",
];

const PLACE_COLORS = [
  "#FF6B6B", "#4ECDC4", "#845EC2", "#F9A826",
  "#3B82F6", "#EC4899", "#2ECC71", "#FF9671",
];

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Renders the vertical bar chart for either 12 months (year mode) or days of month (month mode)
 */
export function renderPrimaryBarChart(container, items, { topIndex = -1 } = {}) {
  const maxCount = Math.max(1, ...items.map((d) => d.count));

  const barsHtml = items
    .map((item, idx) => {
      const pct = Math.round((item.count / maxCount) * 100);
      const color = MONTH_COLORS[idx % MONTH_COLORS.length];
      const isTop = idx === topIndex && item.count > 0;
      const ratingText = item.count > 0 ? `★${item.avgRating.toFixed(1)}` : "";
      const title = `${item.fullLabel}: ${item.count} poo${item.count === 1 ? "" : "s"}${
        item.count > 0 ? ` (avg rating ${item.avgRating.toFixed(1)}/5)` : ""
      }`;

      return `
        <div class="bar-col ${isTop ? "is-top" : ""}" title="${escapeHtml(title)}">
          <div class="bar-count">${item.count > 0 ? item.count : ""}</div>
          <div class="bar-track">
            <div class="bar-fill" style="height:${item.count > 0 ? Math.max(6, pct) : 0}%; background: linear-gradient(180deg, ${color}, ${color}cc);"></div>
          </div>
          <div class="bar-label">${escapeHtml(item.label)}</div>
          <div class="bar-rating">${ratingText || "&nbsp;"}</div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `<div class="bar-chart-scroll"><div class="bar-chart">${barsHtml}</div></div>`;
}

/**
 * Renders the Where You Went horizontal bar breakdown
 */
export function renderLocationsChart(container, locations) {
  if (!locations.length) {
    container.innerHTML = `<p class="muted">No locations recorded yet.</p>`;
    return;
  }

  const total = locations.reduce((acc, l) => acc + l.count, 0);
  const max = locations[0].count;

  const html = locations
    .slice(0, 8)
    .map((loc, idx) => {
      const pct = Math.round((loc.count / total) * 100);
      const barW = Math.max(6, Math.round((loc.count / max) * 100));
      const color = PLACE_COLORS[idx % PLACE_COLORS.length];
      return `
        <div class="h-bar-row">
          <div class="h-bar-meta">
            <span class="h-bar-left">
              <span>${loc.emoji}</span>
              <span>${escapeHtml(loc.name)}</span>
            </span>
            <span class="h-bar-right">
              <strong>${loc.count}</strong> (${pct}%) · ★ ${loc.avgRating.toFixed(1)}
            </span>
          </div>
          <div class="h-bar-track">
            <div class="h-bar-fill" style="width:${barW}%; background:${color};"></div>
          </div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `<div class="h-bars">${html}</div>`;
}

/**
 * Renders the 7 consistency types with their cartoon SVGs
 */
export function renderConsistencyChart(container, countsByType, total) {
  const max = Math.max(1, ...Object.values(countsByType));

  const html = CONSISTENCY_TYPES.map((c) => {
    const count = countsByType[c.type] || 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const barW = count > 0 ? Math.max(6, Math.round((count / max) * 100)) : 0;

    return `
      <div class="cons-chart-row">
        <div class="cons-mini-icon">${c.svg}</div>
        <div class="cons-chart-body">
          <div class="h-bar-meta">
            <span class="h-bar-left">
              <span>${escapeHtml(c.name)}</span>
              <span style="font-size:0.74rem; color:${c.color}; font-weight:800;">(${c.badge})</span>
            </span>
            <span class="h-bar-right"><strong>${count}</strong> (${pct}%)</span>
          </div>
          <div class="h-bar-track" style="margin-top:4px;">
            <div class="h-bar-fill" style="width:${barW}%; background:${c.color};"></div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  container.innerHTML = `<div class="h-bars">${html}</div>`;
}

/**
 * Renders Day-of-Week horizontal bar chart
 */
export function renderWeekdayChart(container, weekdays) {
  const max = Math.max(1, ...weekdays.map((w) => w.count));
  const colors = ["#FF6B6B", "#FF9671", "#F9A826", "#2ECC71", "#4ECDC4", "#5B86E5", "#845EC2"];

  const html = weekdays
    .map((w, idx) => {
      const barW = w.count > 0 ? Math.max(6, Math.round((w.count / max) * 100)) : 0;
      return `
        <div class="h-bar-row">
          <div class="h-bar-meta">
            <span class="h-bar-left">${w.name}</span>
            <span class="h-bar-right"><strong>${w.count}</strong>${w.count > 0 ? ` · ★ ${w.avgRating.toFixed(1)}` : ""}</span>
          </div>
          <div class="h-bar-track">
            <div class="h-bar-fill" style="width:${barW}%; background:${colors[idx]};"></div>
          </div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `<div class="h-bars">${html}</div>`;
}

/**
 * Renders Peak Poo Hours (4 time-of-day buckets)
 */
export function renderHourBucketsChart(container, buckets) {
  const max = Math.max(...buckets.map((b) => b.count));

  const html = buckets
    .map((b) => {
      const isPeak = b.count === max && b.count > 0;
      return `
        <div class="hour-bucket ${isPeak ? "peak" : ""}">
          <div class="hour-bucket-emoji">${b.emoji}</div>
          <div class="hour-bucket-val">${b.count}</div>
          <div class="hour-bucket-lbl">${b.label}</div>
          <div style="font-size:0.7rem; color:#8A7E96; font-weight:700;">${b.range}</div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `<div class="hour-grid">${html}</div>`;
}

/**
 * Renders Friend Squad Leaderboard
 */
export function renderSquadLeaderboard(container, rows) {
  const medals = ["🥇", "🥈", "🥉"];

  container.innerHTML = rows
    .map((r, idx) => {
      const sig = r.topConsistency ? getConsistencyInfo(r.topConsistency) : null;
      return `
        <div class="squad-row">
          <div class="squad-left">
            <div class="squad-rank">${medals[idx] || `#${idx + 1}`}</div>
            <div class="squad-avatar" style="background:${r.friend.color};">${escapeHtml(r.friend.emoji)}</div>
            <div>
              <div class="squad-name">${escapeHtml(r.friend.name)}</div>
              <div class="muted" style="font-size:0.8rem;">
                Fav spot: ${escapeHtml(r.favLocation || "—")}
              </div>
            </div>
          </div>
          <div class="squad-metrics">
            <span class="squad-pill">💩 ${r.count} poos</span>
            <span class="squad-pill">⭐ ${r.count > 0 ? r.avgRating.toFixed(2) : "—"}</span>
            <span class="squad-pill">✨ ${sig ? sig.shortName : "—"}</span>
          </div>
        </div>
      `;
    })
    .join("");
}
