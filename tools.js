/* CryptoPlace Tools: calculators fed from allCoinsCache (loaded by /app.js).
   The calculator functions are pure so they can be unit-tested in Node. */
(function (root) {
  "use strict";

  // ---------- Pure calculators ----------

  function toNum(v) {
    if (v === null || v === undefined || String(v).trim() === "") return NaN;
    var n = Number(v);
    return isFinite(n) ? n : NaN;
  }

  // (a) Price of coin A if it had the target's market cap (current supply assumed constant).
  //   multiple = targetMarketCap / coinMarketCap ; hypotheticalPrice = price * multiple
  function calcMarketCapOf(coin, target) {
    if (!coin || !target) return { error: "Select a coin and a target." };
    var price = toNum(coin.price), cap = toNum(coin.marketCap), tCap = toNum(target.marketCap);
    if (!(price > 0) || !(cap > 0) || !(tCap > 0)) return { error: "Market data is unavailable for this pair." };
    var multiple = tCap / cap;
    return { price: price, marketCap: cap, targetMarketCap: tCap, multiple: multiple, hypotheticalPrice: price * multiple, changePct: (multiple - 1) * 100 };
  }

  // (b) What-if ROI: coins = invested / buy ; value = coins * sell ; P/L = value - invested ; % = P/L / invested
  function calcWhatIf(input) {
    var invested = toNum(input.invested), buy = toNum(input.buyPrice), sell = toNum(input.sellPrice);
    if (!(invested > 0)) return { error: "Enter an investment amount greater than 0." };
    if (!(buy > 0)) return { error: "Enter a buy price greater than 0." };
    if (!(sell >= 0)) return { error: "Enter a sell price of 0 or more." };
    var coins = invested / buy, value = coins * sell, pnl = value - invested;
    return { invested: invested, coins: coins, value: value, pnl: pnl, pnlPct: (pnl / invested) * 100 };
  }

  // (c) Isolated-margin liquidation estimate.
  //   size = margin * leverage ; qty = size / entry
  //   long : liq = entry * (1 - 1/lev + mmr) ; short: liq = entry * (1 + 1/lev - mmr)
  //   distance% = |entry - liq| / entry * 100        (mmr passed as a percentage, e.g. 0.5)
  function calcLiquidation(input) {
    var side = input.side === "short" ? "short" : "long";
    var entry = toNum(input.entry), lev = toNum(input.leverage), margin = toNum(input.margin), mmrPct = toNum(input.mmrPct);
    if (!(entry > 0)) return { error: "Enter an entry price greater than 0." };
    if (!(lev >= 1 && lev <= 125)) return { error: "Leverage must be between 1x and 125x." };
    if (!(margin > 0)) return { error: "Enter a margin amount greater than 0." };
    if (!(mmrPct >= 0 && mmrPct <= 10)) return { error: "Maintenance margin rate must be between 0% and 10%." };
    var mmr = mmrPct / 100;
    if (mmr >= 1 / lev) return { error: "Maintenance margin rate must be lower than 1 / leverage (" + (100 / lev).toFixed(2) + "%)." };
    var size = margin * lev;
    var liq = side === "long" ? entry * (1 - 1 / lev + mmr) : entry * (1 + 1 / lev - mmr);
    return { side: side, size: size, qty: size / entry, liq: liq, distancePct: (Math.abs(entry - liq) / entry) * 100 };
  }

  var api = { toNum: toNum, calcMarketCapOf: calcMarketCapOf, calcWhatIf: calcWhatIf, calcLiquidation: calcLiquidation };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CPTools = api;

  if (typeof document === "undefined" || typeof document.addEventListener !== "function") return;

  // ---------- Formatting ----------

  function fmtUsd(n) {
    if (!isFinite(n)) return "—";
    var abs = Math.abs(n);
    if (abs > 0 && abs < 1) return "$" + n.toFixed(abs < 0.01 ? 6 : 4);
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtCompact(n) {
    if (!isFinite(n)) return "—";
    if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    return fmtUsd(n);
  }
  function fmtPct(n) { return isFinite(n) ? (n >= 0 ? "+" : "") + n.toFixed(2) + "%" : "—"; }
  function fmtQty(n) { return isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 8 : 4 }) : "—"; }
  function fmtMult(n) { return !isFinite(n) ? "—" : (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + "x"; }

  // ---------- Data helpers (allCoinsCache comes from /app.js) ----------

  function coins() { return typeof allCoinsCache !== "undefined" && Array.isArray(allCoinsCache) ? allCoinsCache : []; }
  function info(id) {
    var c = coins().find(function (x) { return x.id === id; });
    if (!c || !c.quotes || !c.quotes.USD) return null;
    return { id: c.id, name: c.name, symbol: c.symbol, price: c.quotes.USD.price, marketCap: c.quotes.USD.market_cap };
  }
  function $(id) { return document.getElementById(id); }
  function setText(id, t) { var el = $(id); if (el) el.textContent = t; }
  function setTone(id, n) { var el = $(id); if (el) el.style.color = n > 0 ? "#22c55e" : n < 0 ? "#ef4444" : "#f8fafc"; }

  function fillCoinSelect(sel, search, preferred) {
    if (!sel) return;
    var prev = sel.value || preferred, q = search ? search.value.toLowerCase().trim() : "";
    var list = coins().filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) !== -1 || c.symbol.toLowerCase().indexOf(q) !== -1 || c.id === prev;
    });
    sel.textContent = "";
    list.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.id; o.textContent = c.name + " (" + c.symbol + ")";
      sel.appendChild(o);
    });
    if (list.some(function (c) { return c.id === prev; })) sel.value = prev;
    else if (list.length) sel.value = list[0].id;
  }

  function fillTargetSelect(sel) {
    if (!sel) return;
    var prev = sel.value || "btc-bitcoin";
    sel.textContent = "";
    var pop = document.createElement("optgroup"); pop.label = "Popular";
    var all = document.createElement("optgroup"); all.label = "All coins";
    coins().forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.id; o.textContent = c.name + " (" + c.symbol + ")";
      (c.id === "btc-bitcoin" || c.id === "eth-ethereum" ? pop : all).appendChild(o);
    });
    if (pop.children.length) sel.appendChild(pop);
    sel.appendChild(all);
    sel.value = prev;
    if (!sel.value && sel.options.length) sel.selectedIndex = 0;
  }

  function priceStr(p) { return p >= 1 ? String(Math.round(p * 100) / 100) : String(Number(p.toPrecision(4))); }

  // ---------- Page wiring ----------

  var ready = false, dirty = { buy: false, sell: false, entry: false }, side = "long";

  function renderMarketCapOf() {
    var a = info($("mc-coin") && $("mc-coin").value), t = info($("mc-target") && $("mc-target").value);
    var cta = $("mc-cta"), err = $("mc-error");
    if (cta) cta.textContent = "Buy " + (a ? a.name : "Crypto") + " on Bybit →";
    if (!a || !t) { err.textContent = coins().length ? "Select a coin and a target." : "Loading live market data..."; ["mc-price","mc-target-cap","mc-new-price","mc-multiple","mc-change"].forEach(function (i) { setText(i, "—"); }); return; }
    var r = calcMarketCapOf(a, t);
    if (r.error) { err.textContent = r.error; return; }
    err.textContent = "";
    setText("mc-price", fmtUsd(r.price));
    setText("mc-target-cap", t.name + " market cap: " + fmtCompact(r.targetMarketCap) + " (" + a.symbol + ": " + fmtCompact(r.marketCap) + ")");
    setText("mc-new-price", fmtUsd(r.hypotheticalPrice));
    setText("mc-multiple", fmtMult(r.multiple));
    setText("mc-change", fmtPct(r.changePct));
    setTone("mc-change", r.changePct);
    setText("mc-headline", a.name + " at " + t.name + "'s market cap");
  }

  function renderWhatIf() {
    var c = info($("wi-coin") && $("wi-coin").value), err = $("wi-error");
    if (c) {
      if (!dirty.buy) $("wi-buy").value = priceStr(c.price);
      if (!dirty.sell) $("wi-sell").value = priceStr(c.price);
    }
    var r = calcWhatIf({ invested: $("wi-amount").value, buyPrice: $("wi-buy").value, sellPrice: $("wi-sell").value });
    if (r.error) { err.textContent = coins().length || ($("wi-buy").value !== "") ? r.error : "Loading live market data..."; ["wi-coins","wi-value","wi-pnl","wi-pct"].forEach(function (i) { setText(i, "—"); setTone(i, 0); }); return; }
    err.textContent = "";
    setText("wi-coins", fmtQty(r.coins) + (c ? " " + c.symbol : ""));
    setText("wi-value", fmtUsd(r.value));
    setText("wi-pnl", (r.pnl >= 0 ? "+" : "-") + fmtUsd(Math.abs(r.pnl)));
    setText("wi-pct", fmtPct(r.pnlPct));
    setTone("wi-pnl", r.pnl); setTone("wi-pct", r.pnl);
  }

  function renderLiquidation() {
    var c = info($("lv-coin") && $("lv-coin").value), err = $("lv-error");
    if (c && !dirty.entry) $("lv-entry").value = priceStr(c.price);
    var r = calcLiquidation({ side: side, entry: $("lv-entry").value, leverage: $("lv-lev").value, margin: $("lv-margin").value, mmrPct: $("lv-mmr").value });
    if (r.error) { err.textContent = coins().length || $("lv-entry").value !== "" ? r.error : "Loading live market data..."; ["lv-size","lv-qty","lv-liq","lv-dist"].forEach(function (i) { setText(i, "—"); }); return; }
    err.textContent = "";
    setText("lv-size", fmtUsd(r.size));
    setText("lv-qty", fmtQty(r.qty) + (c ? " " + c.symbol : ""));
    setText("lv-liq", fmtUsd(r.liq));
    setText("lv-dist", r.distancePct.toFixed(2) + "% " + (side === "long" ? "below" : "above") + " entry");
  }

  function renderAll() { if (!ready) return; renderMarketCapOf(); renderWhatIf(); renderLiquidation(); updateStatus(); }

  function updateStatus() {
    var el = $("tools-status"); if (!el) return;
    el.textContent = coins().length ? "Live prices loaded for " + coins().length + " coins." : "Loading live market data...";
  }

  function onCoins() {
    if (!ready) return;
    fillCoinSelect($("mc-coin"), $("mc-search"), "eth-ethereum");
    fillTargetSelect($("mc-target"));
    fillCoinSelect($("wi-coin"), $("wi-search"), "btc-bitcoin");
    fillCoinSelect($("lv-coin"), $("lv-search"), "btc-bitcoin");
    renderAll();
  }

  // Register early: app.js may dispatch before DOMContentLoaded handlers run.
  document.addEventListener("cp:coins-updated", onCoins);

  document.addEventListener("DOMContentLoaded", function () {
    if (!$("mc-coin")) return;
    ready = true;

    [["mc-search","mc-coin","eth-ethereum"],["wi-search","wi-coin","btc-bitcoin"],["lv-search","lv-coin","btc-bitcoin"]].forEach(function (m) {
      $(m[0]).addEventListener("input", function () { fillCoinSelect($(m[1]), $(m[0]), m[2]); resetPrefill(m[1]); renderAll(); });
    });
    function resetPrefill(selId) {
      if (selId === "wi-coin") { dirty.buy = false; dirty.sell = false; }
      if (selId === "lv-coin") dirty.entry = false;
    }
    ["mc-coin","mc-target"].forEach(function (id) { $(id).addEventListener("change", renderMarketCapOf); });
    $("wi-coin").addEventListener("change", function () { resetPrefill("wi-coin"); renderWhatIf(); });
    $("lv-coin").addEventListener("change", function () { resetPrefill("lv-coin"); renderLiquidation(); });
    $("wi-amount").addEventListener("input", renderWhatIf);
    $("wi-buy").addEventListener("input", function () { dirty.buy = true; renderWhatIf(); });
    $("wi-sell").addEventListener("input", function () { dirty.sell = true; renderWhatIf(); });
    $("lv-entry").addEventListener("input", function () { dirty.entry = true; renderLiquidation(); });
    $("lv-margin").addEventListener("input", renderLiquidation);
    $("lv-mmr").addEventListener("input", renderLiquidation);
    $("lv-lev").addEventListener("input", function () { var v = Number($("lv-lev").value); if (v >= 1 && v <= 125) $("lv-lev-range").value = v; renderLiquidation(); });
    $("lv-lev-range").addEventListener("input", function () { $("lv-lev").value = $("lv-lev-range").value; renderLiquidation(); });
    ["long","short"].forEach(function (s) {
      $("lv-" + s).addEventListener("click", function () {
        side = s;
        ["long","short"].forEach(function (x) { $("lv-" + x).setAttribute("aria-pressed", x === s ? "true" : "false"); });
        renderLiquidation();
      });
    });

    if (typeof wireAffiliateCtas === "function") wireAffiliateCtas();
    onCoins();

    // If live data never arrives, say so (calculators still work with manual prices).
    setTimeout(function () {
      if (!coins().length) setText("tools-status", "Live market data is temporarily unavailable. Enter prices manually; data will refresh automatically.");
    }, 10000);
  });
})(typeof window !== "undefined" ? window : globalThis);
