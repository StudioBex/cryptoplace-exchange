(function () {
  var mount = document.getElementById("header");
  if (!mount) return;

  var NAV = [
    { href: "/", label: "Markets", match: function (path) { return path === "/" || /(^|\/)index\.html$/.test(path); } },
    { href: "/supported-coins.html", label: "Top 100 Coins", match: function (path) { return path.indexOf("supported-coins") !== -1; } },
    { href: "/tools.html", label: "Tools", match: function (path) { return path.indexOf("tools.html") !== -1; } },
    { href: "/fees.html", label: "Fees", match: function (path) { return path.indexOf("fees.html") !== -1; } },
    { href: "/security.html", label: "Security", match: function (path) { return path.indexOf("security.html") !== -1; } },
    { href: "/how-it-works.html", label: "How It Works", match: function (path) { return path.indexOf("how-it-works") !== -1; } },
    { href: "/faq.html", label: "FAQ", match: function (path) { return path.indexOf("faq.html") !== -1; } }
  ];

  function affiliateHref() {
    if (typeof SITE_CONFIG !== "undefined" && SITE_CONFIG && SITE_CONFIG.affiliateLink) {
      return SITE_CONFIG.affiliateLink;
    }
    return "https://" + "partner." + "bybit.com" + "/b/CRYPTOPLACE";
  }

  var style = document.createElement("style");
  style.setAttribute("data-cp-header", "true");
  style.textContent = [
    ".cp-header{position:sticky;top:0;z-index:200;background:rgba(8,13,24,.88);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(148,163,184,.16);}",
    ".cp-bar{max-width:1180px;margin:0 auto;padding:.7rem 1.15rem;display:flex;align-items:center;gap:.75rem;}",
    ".cp-logo{display:flex;align-items:center;gap:.55rem;text-decoration:none;flex:0 0 auto;min-width:0;}",
    ".cp-mark{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(145deg,#1d4ed8,#10b981);color:#fff;font-weight:800;font-size:.95rem;box-shadow:0 8px 20px rgba(16,185,129,.22);}",
    ".cp-brand{display:flex;flex-direction:column;line-height:1.05;}",
    ".cp-brand strong{font-size:1.05rem;letter-spacing:-.03em;color:#f8fafc;font-weight:750;}",
    ".cp-brand span{font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:#94a3b8;font-weight:600;}",
    ".cp-nav{display:flex;align-items:center;gap:.2rem;margin-left:auto;}",
    ".cp-link{color:#cbd5e1;text-decoration:none;padding:.48rem .72rem;border-radius:999px;font-weight:560;font-size:.9rem;line-height:1;border:1px solid transparent;transition:background .18s,color .18s,border-color .18s;white-space:nowrap;}",
    ".cp-link:hover{background:rgba(30,41,59,.9);color:#fff;}",
    ".cp-link.is-active{background:rgba(59,130,246,.16);color:#bfdbfe;border-color:rgba(96,165,250,.35);}",
    ".cp-cta{margin-left:.55rem;display:inline-flex;align-items:center;justify-content:center;gap:.4rem;background:linear-gradient(135deg,#34d399 0%,#059669 100%);color:#042f2e;text-decoration:none;font-weight:800;font-size:.88rem;letter-spacing:-.01em;padding:.62rem .95rem;border-radius:999px;border:1px solid rgba(167,243,208,.55);box-shadow:0 8px 22px rgba(16,185,129,.28);white-space:nowrap;transition:transform .18s,box-shadow .18s,filter .18s;}",
    ".cp-cta:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 12px 26px rgba(16,185,129,.38);color:#022c22;}",
    ".cp-cta:focus-visible,.cp-link:focus-visible,.cp-burger:focus-visible{outline:2px solid #34d399;outline-offset:2px;}",
    ".cp-burger{display:none;margin-left:auto;width:42px;height:42px;border-radius:12px;border:1px solid rgba(148,163,184,.28);background:rgba(15,23,42,.7);color:#e2e8f0;align-items:center;justify-content:center;cursor:pointer;padding:0;}",
    ".cp-burger span,.cp-burger span:before,.cp-burger span:after{display:block;width:18px;height:2px;border-radius:2px;background:currentColor;position:relative;transition:transform .2s,opacity .2s;}",
    ".cp-burger span:before,.cp-burger span:after{content:'';position:absolute;left:0;}",
    ".cp-burger span:before{top:-6px;}",
    ".cp-burger span:after{top:6px;}",
    ".cp-header.is-open .cp-burger span{background:transparent;}",
    ".cp-header.is-open .cp-burger span:before{top:0;transform:rotate(45deg);}",
    ".cp-header.is-open .cp-burger span:after{top:0;transform:rotate(-45deg);}",
    "@media (max-width:1040px){",
    ".cp-bar{position:relative;}",
    ".cp-burger{display:inline-flex;}",
    ".cp-nav{display:none;position:absolute;top:calc(100% + .7rem);left:.7rem;right:.7rem;margin:0;flex-direction:column;align-items:stretch;gap:.25rem;padding:.55rem;background:#0b1220;border:1px solid rgba(148,163,184,.2);border-radius:16px;box-shadow:0 22px 50px rgba(0,0,0,.4);}",
    ".cp-header.is-open .cp-nav{display:flex;}",
    ".cp-link{padding:.8rem .9rem;border-radius:12px;font-size:.98rem;}",
    ".cp-cta{margin:.35rem 0 0;padding:.85rem 1rem;font-size:.98rem;}",
    ".cp-brand span{display:none;}",
    "}"
  ].join("");
  document.head.appendChild(style);

  var path = window.location.pathname || "/";
  var header = document.createElement("header");
  header.className = "cp-header";

  var bar = document.createElement("div");
  bar.className = "cp-bar";

  var logo = document.createElement("a");
  logo.className = "cp-logo";
  logo.href = "/";
  var mark = document.createElement("span");
  mark.className = "cp-mark";
  mark.textContent = "C";
  mark.setAttribute("aria-hidden", "true");
  var brand = document.createElement("span");
  brand.className = "cp-brand";
  var brandName = document.createElement("strong");
  brandName.textContent = "CryptoPlace";
  var brandSub = document.createElement("span");
  brandSub.textContent = "Exchange";
  brand.appendChild(brandName);
  brand.appendChild(brandSub);
  logo.appendChild(mark);
  logo.appendChild(brand);

  var burger = document.createElement("button");
  burger.className = "cp-burger";
  burger.type = "button";
  burger.setAttribute("aria-label", "Open menu");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-controls", "cp-nav");
  var burgerBar = document.createElement("span");
  burger.appendChild(burgerBar);

  var nav = document.createElement("nav");
  nav.className = "cp-nav";
  nav.id = "cp-nav";
  nav.setAttribute("aria-label", "Primary");

  NAV.forEach(function (item) {
    var a = document.createElement("a");
    a.className = "cp-link" + (item.match(path) ? " is-active" : "");
    a.href = item.href;
    a.textContent = item.label;
    if (item.match(path)) a.setAttribute("aria-current", "page");
    nav.appendChild(a);
  });

  var cta = document.createElement("a");
  cta.className = "cp-cta";
  cta.id = "cp-bonus-btn";
  cta.textContent = "Claim $5,130 Bonus";
  nav.appendChild(cta);

  bar.appendChild(logo);
  bar.appendChild(burger);
  bar.appendChild(nav);
  header.appendChild(bar);
  mount.textContent = "";
  mount.appendChild(header);

  function wireCta() {
    var href = affiliateHref();
    cta.href = href;
    cta.target = "_blank";
    cta.rel = "noopener sponsored";
  }
  wireCta();
  document.addEventListener("DOMContentLoaded", wireCta);
  window.addEventListener("load", wireCta);

  function setOpen(open) {
    header.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  burger.addEventListener("click", function () {
    setOpen(!header.classList.contains("is-open"));
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", function (event) {
    if (!header.contains(event.target)) setOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setOpen(false);
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 1040) setOpen(false);
  });
})();
