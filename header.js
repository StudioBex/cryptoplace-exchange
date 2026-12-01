document.addEventListener('DOMContentLoaded', function () {
  const header = document.createElement('header');
  header.innerHTML = `
    <div style="background:#0a0e1a; padding:15px 0; position:sticky; top:0; z-index:100;">
      <div style="max-width:1100px; margin:0 auto; display:flex; justify-content:space-between; align-items:center; padding:0 20px; flex-wrap:wrap; gap:10px;">
        <a href="/" style="color:#00d4ff; font-size:22px; font-weight:bold; text-decoration:none;">CryptoPlace</a>
        <nav style="display:flex; gap:18px; flex-wrap:wrap;">
          <a href="/" style="color:#fff; text-decoration:none;">Home</a>
          <a href="/how-it-works.html" style="color:#fff; text-decoration:none;">How it works</a>
          <a href="/supported-coins.html" style="color:#fff; text-decoration:none;">Coins</a>
          <a href="/fees.html" style="color:#fff; text-decoration:none;">Fees</a>
          <a href="/roadmap.html" style="color:#fff; text-decoration:none;">Roadmap</a>
          <a href="/early-access.html" style="color:#fff; text-decoration:none;">Early Access</a>
          <a href="/faq.html" style="color:#fff; text-decoration:none;">FAQ</a>
          <a href="/security.html" style="color:#fff; text-decoration:none;">Security</a>
          <a href="/about.html" style="color:#fff; text-decoration:none;">About</a>
          <a href="/contact.html" style="color:#fff; text-decoration:none;">Contact</a>
        </nav>
      </div>
    </div>
  `;
  document.body.insertBefore(header, document.body.firstChild);
});
