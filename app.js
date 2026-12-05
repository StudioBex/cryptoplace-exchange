// Single source of truth for the Bybit partner link (use SITE_CONFIG.affiliateLink everywhere else).
const AFFILIATE_LINK = "https://" + "partner." + "bybit.com" + "/b/CRYPTOPLACE";

const SITE_CONFIG = {
  brandName: "CryptoPlace Exchange",
  affiliateLink: AFFILIATE_LINK,
  affiliateButtonText: "Buy",
  refreshIntervalMs: 60000,
  promoBanners: [
    {
      active: true,
      badge: "LIMITED EVENT • DEC 1 – DEC 31",
      title: "🎄 Bybit Advent Calendar: €20,000 in EURC",
      subtitle: "Join via CryptoPlace and unlock daily holiday rewards before Dec 31.",
      buttonText: "Claim €20,000 →",
      link: AFFILIATE_LINK,
      bg: "linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)",
      border: "#4f46e5"
    },
    {
      active: true,
      badge: "NEW USER BONUS 🔥",
      title: "$100 Welcome + $5,030 TradFi Rewards",
      subtitle: "Sign up with code CRYPTOPLACE to unlock exclusive trading & deposit bonuses.",
      buttonText: "Claim $5,130 Bonus →",
      link: AFFILIATE_LINK,
      bg: "linear-gradient(135deg, #064e3b 0%, #1e293b 100%)",
      border: "#10b981"
    }
  ]
};

let allCoinsCache = [];
let fiatRates = { USD: 1, EUR: 0.92, RON: 4.58 };
let lastGlobalStats = null;
let watchlist = JSON.parse(localStorage.getItem("cp_watchlist") || "[]");

function setChangeBadge(el, change) {
  if (!el) return;
  if (change === undefined || change === null || isNaN(change)) {
    el.textContent = "-";
    return;
  }
  const num = Number(change);
  el.style.color = num >= 0 ? "#10b981" : "#ef4444";
  el.style.fontWeight = "600";
  el.textContent = (num >= 0 ? "+" : "") + num.toFixed(2) + "%";
}

function formatMoney(num) {
  if (!num) return "-";
  if (num >= 1e12) return "$" + (num / 1e12).toFixed(2) + "T";
  if (num >= 1e9) return "$" + (num / 1e9).toFixed(2) + "B";
  if (num >= 1e6) return "$" + (num / 1e6).toFixed(2) + "M";
  return "$" + Number(num).toLocaleString(undefined, { maximumFractionDigits: 2 });
}
function toggleWatchlist(coinId) {
  const idx = watchlist.indexOf(coinId);
  if (idx > -1) watchlist.splice(idx, 1);
  else watchlist.push(coinId);
  localStorage.setItem("cp_watchlist", JSON.stringify(watchlist));
  renderMarketTable();
}

async function loadFearAndGreed() {
  const el = document.getElementById("fng-value");
  const labelEl = document.getElementById("fng-label");
  if (!el) return;
  try {
    const res = await fetch("https://" + "api." + "alternative.me" + "/fng/");
    const data = await res.json();
    const item = data.data[0];
    const val = parseInt(item.value, 10);
    el.style.color = val <= 30 ? "#ef4444" : (val >= 65 ? "#22c55e" : "#eab308");
    el.textContent = val + "/100";
    if (labelEl) labelEl.textContent = item.value_classification;
  } catch (e) {
    el.textContent = "50/100";
    if (labelEl) labelEl.textContent = "Neutral";
  }
}

async function loadFiatRates() {
  try {
    const res = await fetch("https://" + "open." + "er-api.com" + "/v6/latest/USD");
    const data = await res.json();
    if (data && data.rates) {
      fiatRates.EUR = data.rates.EUR || 0.92;
      fiatRates.RON = data.rates.RON || 4.58;
    }
  } catch (e) {}
}
function updateConverter() {
  const amountInput = document.getElementById("conv-amount");
  const coinSelect = document.getElementById("conv-coin");
  const fiatSelect = document.getElementById("conv-fiat");
  const resultEl = document.getElementById("conv-result");
  if (!amountInput || !coinSelect || !fiatSelect || !resultEl) return;
  const amount = parseFloat(amountInput.value) || 0;
  const coin = allCoinsCache.find(function(c) { return c.id === coinSelect.value; });
  if (!coin) return;
  const total = amount * coin.quotes.USD.price * (fiatRates[fiatSelect.value] || 1);
  resultEl.textContent = amount + " " + coin.symbol + " = " + total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + fiatSelect.value;
}

function setupConverter(coins) {
  const coinSelect = document.getElementById("conv-coin");
  if (!coinSelect) return;
  if (coinSelect.options.length === 0) {
    coins.slice(0, 30).forEach(function(c) {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name + " (" + c.symbol + ")";
      coinSelect.appendChild(opt);
    });
  }
  updateConverter();
}

function setChartSymbol(symbol) {
  const container = document.getElementById("tv-chart-box");
  if (!container) return;
  container.textContent = "";
  const widgetDiv = document.createElement("div");
  widgetDiv.style.cssText = "height:420px;width:100%";
  const script = document.createElement("script");
  script.type = "text/javascript";
  script.src = "https://" + "s3." + "tradingview.com" + "/external-embedding/embed-widget-advanced-chart.js";
  script.async = true;
  script.textContent = JSON.stringify({
    autosize: true,
    symbol: symbol,
    interval: "60",
    timezone: "Etc/UTC",
    theme: "dark",
    style: "1",
    locale: "en",
    hide_top_toolbar: false,
    allow_symbol_change: true,
    calendar: false,
    support_host: "https://" + "www." + "tradingview.com"
  });
  widgetDiv.appendChild(script);
  container.appendChild(widgetDiv);
}
function makeCell(text, styleText) {
  const td = document.createElement("td");
  td.textContent = text;
  td.style.cssText = styleText || "padding:12px 10px";
  return td;
}

function renderMarketTable() {
  const box = document.getElementById("market-table");
  if (!box) return;
  const searchEl = document.getElementById("coin-search");
  const favEl = document.getElementById("only-watchlist");
  const q = searchEl ? searchEl.value.toLowerCase().trim() : "";
  const onlyFav = favEl ? favEl.checked : false;
  const isFullPage = window.location.pathname.includes("supported-coins");
  const filtered = allCoinsCache.filter(function(c) {
    return (c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)) && (!onlyFav || watchlist.includes(c.id));
  });
  const list = isFullPage ? filtered : filtered.slice(0, 50);
  box.textContent = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.textContent = "No cryptocurrencies match your filter.";
    p.style.cssText = "color:#94a3b8;padding:1rem";
    box.appendChild(p);
    return;
  }
  const table = document.createElement("table");
  table.style.cssText = "width:100%;border-collapse:collapse;text-align:left;min-width:680px";
  const thead = document.createElement("thead");
  const hRow = document.createElement("tr");
  hRow.style.cssText = "border-bottom:1px solid #334155;color:#94a3b8;font-size:0.85rem";
  ["★", "#", "Coin", "Price", "24h %", "7d %", "Market Cap", "Action"].forEach(function(h, i) {
    const th = document.createElement("th");
    th.textContent = h;
    th.style.cssText = i === 7 ? "padding:10px;text-align:right" : "padding:10px";
    hRow.appendChild(th);
  });
  thead.appendChild(hRow);
  table.appendChild(thead);
  const tbody = document.createElement("tbody");
  list.forEach(function(c) {
    const qData = c.quotes.USD;
    const tr = document.createElement("tr");
    tr.style.cssText = "border-bottom:1px solid #334155";
    const starTd = makeCell("★", "padding:12px 10px;cursor:pointer;font-size:1.1rem;color:" + (watchlist.includes(c.id) ? "#eab308" : "#475569"));
    starTd.onclick = function() { toggleWatchlist(c.id); };
    tr.appendChild(starTd);
    tr.appendChild(makeCell(c.rank, "padding:12px 10px;color:#94a3b8"));
    const nameTd = document.createElement("td");
    nameTd.style.cssText = "padding:12px 10px;font-weight:600";
    const link = document.createElement("a");
    link.href = "/coin.html?id=" + c.id;
    link.textContent = c.name + " (" + c.symbol + ")";
    link.style.cssText = "color:#f8fafc;text-decoration:none";
    nameTd.appendChild(link);
    tr.appendChild(nameTd);
    const pStr = qData.price < 1 ? "$" + qData.price.toFixed(4) : "$" + qData.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    tr.appendChild(makeCell(pStr, "padding:12px 10px;font-weight:600"));
    const td24 = makeCell("");
    setChangeBadge(td24, qData.percent_change_24h);
    tr.appendChild(td24);
    const td7d = makeCell("");
    setChangeBadge(td7d, qData.percent_change_7d);
    tr.appendChild(td7d);
    tr.appendChild(makeCell(formatMoney(qData.market_cap), "padding:12px 10px;color:#cbd5e1"));
    const actTd = makeCell("", "padding:12px 10px;text-align:right");
    const btn = document.createElement("a");
    btn.href = SITE_CONFIG.affiliateLink;
    btn.target = "_blank";
    btn.rel = "noopener sponsored";
    btn.textContent = SITE_CONFIG.affiliateButtonText;
    btn.style.cssText = "background:#2563eb;color:#fff;padding:6px 14px;border-radius:6px;text-decoration:none;font-size:0.85rem;font-weight:600";
    actTd.appendChild(btn);
    tr.appendChild(actTd);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  box.appendChild(table);
}
function fillMiniList(elId, list) {
  const box = document.getElementById(elId);
  if (!box) return;
  box.textContent = "";
  list.forEach(function(c) {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #334155";
    const left = document.createElement("span");
    left.textContent = c.symbol + " (" + c.name + ")";
    const right = document.createElement("span");
    const p = c.quotes.USD.price < 1 ? c.quotes.USD.price.toFixed(4) : c.quotes.USD.price.toFixed(2);
    right.textContent = "$" + p + " ";
    const badge = document.createElement("span");
    setChangeBadge(badge, c.quotes.USD.percent_change_24h);
    right.appendChild(badge);
    row.appendChild(left);
    row.appendChild(right);
    box.appendChild(row);
  });
}

function applyGlobalStats(g) {
  if (!g) return;
  lastGlobalStats = g;
  if (document.getElementById("mcap")) document.getElementById("mcap").textContent = formatMoney(g.market_cap_usd);
  if (document.getElementById("vol")) document.getElementById("vol").textContent = formatMoney(g.volume_24h_usd);
  if (document.getElementById("dom")) document.getElementById("dom").textContent = g.bitcoin_dominance_percentage + "%";
  if (document.getElementById("global-cap")) document.getElementById("global-cap").textContent = formatMoney(g.market_cap_usd);
  setChangeBadge(document.getElementById("global-change"), g.market_cap_change_24h);
  renderMarketPulse();
}
function applyCoinsToPage() {
  const ids = { btc: "btc-bitcoin", eth: "eth-ethereum", sol: "sol-solana" };
  Object.keys(ids).forEach(function(k) {
    const coin = allCoinsCache.find(function(c) { return c.id === ids[k]; });
    if (coin && document.getElementById(k + "-price")) {
      document.getElementById(k + "-price").textContent = "$" + coin.quotes.USD.price.toLocaleString(undefined, { maximumFractionDigits: k === "sol" ? 2 : 0 });
      setChangeBadge(document.getElementById(k + "-change"), coin.quotes.USD.percent_change_24h);
    }
  });
  const sorted = allCoinsCache.slice().sort(function(a, b) { return b.quotes.USD.percent_change_24h - a.quotes.USD.percent_change_24h; });
  fillMiniList("gainers", sorted.slice(0, 3));
  fillMiniList("losers", sorted.slice(-3).reverse());
  setupConverter(allCoinsCache);
  renderMarketTable();
  renderMarketPulse();
  // Lets other pages (e.g. tools.html) react to fresh data in allCoinsCache.
  document.dispatchEvent(new CustomEvent("cp:coins-updated", { detail: { count: allCoinsCache.length } }));
}

async function loadAllCryptoData() {
  const cTime = localStorage.getItem("cp_cache_time");
  const cCoins = localStorage.getItem("cp_cache_coins");
  const cGlobal = localStorage.getItem("cp_cache_global");
  if (cTime && cCoins && (Date.now() - Number(cTime) < 120000)) {
    try {
      if (cGlobal) applyGlobalStats(JSON.parse(cGlobal));
      allCoinsCache = JSON.parse(cCoins);
      applyCoinsToPage();
      return;
    } catch (e) {}
  }
  try {
    const gRes = await fetch("https://" + "api." + "coinpaprika.com" + "/v1/global");
    if (gRes.ok) {
      const g = await gRes.json();
      localStorage.setItem("cp_cache_global", JSON.stringify(g));
      applyGlobalStats(g);
    }
  } catch (e) {}
  try {
    const tRes = await fetch("https://" + "api." + "coinpaprika.com" + "/v1/tickers?quotes=USD&limit=100");
    if (!tRes.ok) throw new Error("API");
    allCoinsCache = await tRes.json();
    localStorage.setItem("cp_cache_coins", JSON.stringify(allCoinsCache));
    localStorage.setItem("cp_cache_time", String(Date.now()));
    applyCoinsToPage();
  } catch (err) {
    if (cCoins) {
      allCoinsCache = JSON.parse(cCoins);
      applyCoinsToPage();
      return;
    }
    const box = document.getElementById("market-table");
    if (box) box.textContent = "Temporary API limit. Refreshing...";
  }
}

async function loadNews() {
  const box = document.getElementById("news-container");
  if (!box) return;
  try {
    const res = await fetch("https://" + "api." + "rss2json.com" + "/v1/api.json?rss_url=https%3A%2F%2Fcointelegraph.com%2Frss");
    const data = await res.json();
    if (data.status === "ok" && data.items && data.items.length > 0) {
      box.textContent = "";
      data.items.slice(0, 5).forEach(function(item) {
        const card = document.createElement("div");
        card.style.cssText = "background:#1e293b;padding:1rem;border-radius:8px;border:1px solid #334155";
        const a = document.createElement("a");
        a.href = item.link;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = item.title;
        a.style.cssText = "color:#60a5fa;font-weight:600;text-decoration:none;font-size:1.05rem";
        const p = document.createElement("p");
        p.textContent = "CoinTelegraph • " + item.pubDate.split(" ")[0];
        p.style.cssText = "margin:0.4rem 0 0;font-size:0.85rem;color:#94a3b8";
        card.appendChild(a);
        card.appendChild(p);
        box.appendChild(card);
      });
      return;
    }
    throw new Error("Fallback");
  } catch (err) {
    box.textContent = "";
    const a = document.createElement("a");
    a.href = "https://" + "cointelegraph.com";
    a.target = "_blank";
    a.textContent = "Read Latest Crypto News on CoinTelegraph";
    a.style.cssText = "color:#60a5fa;font-weight:600";
    box.appendChild(a);
  }
}

function calculateDCA() {
  const monthlyEl = document.getElementById("dca-monthly");
  const yearsEl = document.getElementById("dca-years");
  const coinEl = document.getElementById("dca-coin");
  const investedEl = document.getElementById("dca-invested");
  const valueEl = document.getElementById("dca-value");
  const profitEl = document.getElementById("dca-profit");
  if (!monthlyEl || !yearsEl || !coinEl || !investedEl) return;
  const monthly = parseFloat(monthlyEl.value) || 0;
  const years = parseInt(yearsEl.value, 10) || 1;
  const annualRates = { btc: 0.45, eth: 0.38, sol: 0.55 };
  const rate = annualRates[coinEl.value] || 0.35;
  const months = years * 12;
  const totalInvested = monthly * months;
  const monthlyRate = rate / 12;
  const futureValue = monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  const profit = futureValue - totalInvested;
  const pct = totalInvested > 0 ? ((profit / totalInvested) * 100).toFixed(0) : 0;
  investedEl.textContent = "$" + totalInvested.toLocaleString();
  valueEl.textContent = "$" + Math.round(futureValue).toLocaleString();
  profitEl.style.color = profit >= 0 ? "#10b981" : "#ef4444";
  profitEl.textContent = "+$" + Math.round(profit).toLocaleString() + " (+" + pct + "%)";
}

function renderPromoBanner() {
  const slot = document.getElementById("promo-banner-slot");
  if (!slot || !SITE_CONFIG.promoBanners) return;
  const activeList = SITE_CONFIG.promoBanners.filter(function(b) { return b.active; });
  if (activeList.length === 0) return;
  slot.textContent = "";
  const grid = document.createElement("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:1rem;margin:1.5rem 0 0.5rem";
  activeList.forEach(function(p) {
    const box = document.createElement("div");
    box.style.cssText = "background:" + p.bg + ";border:1px solid " + p.border + ";border-radius:10px;padding:1.1rem 1.3rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.8rem";
    const left = document.createElement("div");
    left.style.cssText = "flex:1;min-width:190px";
    const badge = document.createElement("span");
    badge.textContent = p.badge;
    badge.style.cssText = "background:#f59e0b;color:#0f172a;font-size:0.7rem;font-weight:700;padding:2px 8px;border-radius:4px;display:inline-block;margin-bottom:4px";
    const h3 = document.createElement("div");
    h3.textContent = p.title;
    h3.style.cssText = "font-size:1.05rem;font-weight:700;color:#fff";
    const sub = document.createElement("div");
    sub.textContent = p.subtitle;
    sub.style.cssText = "font-size:0.82rem;color:#cbd5e1;margin-top:3px";
    left.appendChild(badge);
    left.appendChild(h3);
    left.appendChild(sub);
    const btn = document.createElement("a");
    btn.href = p.link;
    btn.target = "_blank";
    btn.rel = "noopener sponsored";
    btn.textContent = p.buttonText;
    btn.style.cssText = "background:#22c55e;color:#0f172a;padding:0.65rem 1.1rem;border-radius:8px;text-decoration:none;font-weight:700;font-size:0.85rem;white-space:nowrap";
    box.appendChild(left);
    box.appendChild(btn);
    grid.appendChild(box);
  });
  slot.appendChild(grid);
  const note = document.createElement("p");
  note.textContent = "Bonus & event eligibility varies by region (excluded in EEA under MiCA).";
  note.style.cssText = "color:#94a3b8;font-size:0.75rem;margin:0 0 1.5rem;";
  slot.appendChild(note);
}


// --- Derivatives & Market Pulse (spot-based proxies, NOT exchange derivatives data) ---
// Est. Open Interest = OI_VOLUME_MULTIPLE x global 24h spot volume (rough heuristic).
const OI_VOLUME_MULTIPLE = 0.5;
// Long/short mapping: 50% at 0% avg change, +/-LS_SCALE_PCT_PER_1PCT points per 1% avg change, clamped 5–95%.
const LS_SCALE_PCT_PER_1PCT = 5;

function computeMarketPulse(coins, globalStats) {
  const changes = (coins || [])
    .map(function(c) { const v = c && c.quotes && c.quotes.USD ? c.quotes.USD.percent_change_24h : null; return (v === null || v === undefined || v === "") ? NaN : Number(v); })
    .filter(function(v) { return isFinite(v); });
  const result = { count: changes.length, avgChange: null, longPct: null, shortPct: null, volatility: null, volatilityLabel: null, estOpenInterest: null, globalVolume: null };
  if (changes.length) {
    const avg = changes.reduce(function(s, v) { return s + v; }, 0) / changes.length;
    const variance = changes.reduce(function(s, v) { return s + (v - avg) * (v - avg); }, 0) / changes.length;
    const longPct = Math.min(95, Math.max(5, 50 + avg * LS_SCALE_PCT_PER_1PCT));
    result.avgChange = avg;
    result.longPct = Math.round(longPct * 10) / 10;
    result.shortPct = Math.round((100 - result.longPct) * 10) / 10;
    result.volatility = Math.sqrt(variance);
    result.volatilityLabel = result.volatility < 2 ? "Low" : (result.volatility < 5 ? "Moderate" : "High");
  }
  let vol = globalStats ? Number(globalStats.volume_24h_usd) : NaN;
  if (!isFinite(vol) || vol <= 0) {
    // Fallback: sum of per-coin 24h volume from the ticker list.
    vol = (coins || []).reduce(function(s, c) {
      const v = c && c.quotes && c.quotes.USD ? Number(c.quotes.USD.volume_24h) : 0;
      return s + (isFinite(v) ? v : 0);
    }, 0);
  }
  if (isFinite(vol) && vol > 0) {
    result.globalVolume = vol;
    result.estOpenInterest = vol * OI_VOLUME_MULTIPLE;
  }
  return result;
}

function renderMarketPulse() {
  const longBar = document.getElementById("pulse-long-bar");
  if (!longBar) return;
  const shortBar = document.getElementById("pulse-short-bar");
  const set = function(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; };
  const p = computeMarketPulse(allCoinsCache, lastGlobalStats);
  const track = document.getElementById("pulse-ls-track");
  if (p.longPct === null) {
    longBar.style.width = "50%";
    if (shortBar) shortBar.style.width = "50%";
    set("pulse-long-pct", "—");
    set("pulse-short-pct", "—");
    set("pulse-avg-change", "—");
    set("pulse-volatility", allCoinsCache.length ? "Unavailable" : "Loading...");
    if (track) track.setAttribute("aria-label", "Estimated long vs short ratio: data unavailable");
  } else {
    longBar.style.width = p.longPct + "%";
    if (shortBar) shortBar.style.width = p.shortPct + "%";
    set("pulse-long-pct", p.longPct.toFixed(1) + "%");
    set("pulse-short-pct", p.shortPct.toFixed(1) + "%");
    setChangeBadge(document.getElementById("pulse-avg-change"), p.avgChange);
    set("pulse-volatility", p.volatility.toFixed(2) + "% · " + p.volatilityLabel);
    if (track) track.setAttribute("aria-label", "Estimated longs " + p.longPct.toFixed(1) + "%, shorts " + p.shortPct.toFixed(1) + "%");
  }
  set("pulse-oi", p.estOpenInterest ? formatMoney(p.estOpenInterest) : (allCoinsCache.length ? "Unavailable" : "Loading..."));
}

function wireAffiliateCtas() {
  document.querySelectorAll("[data-affiliate-cta]").forEach(function(el) {
    el.href = SITE_CONFIG.affiliateLink;
    el.target = "_blank";
    el.rel = "noopener sponsored";
  });
}

document.addEventListener("DOMContentLoaded", function() {
  renderPromoBanner();
  wireAffiliateCtas();
  renderMarketPulse();
  loadFiatRates();
  loadFearAndGreed();
  loadAllCryptoData();
  loadNews();
  calculateDCA();
  setChartSymbol("BINANCE:BTCUSDT");
  setInterval(loadAllCryptoData, SITE_CONFIG.refreshIntervalMs);
});

