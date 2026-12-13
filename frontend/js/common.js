'use strict';
const CATEGORIES = [
  { name: 'Electronics', icon: 'cpu' },
  { name: 'Fashion', icon: 'bag-heart' },
  { name: 'Accessories', icon: 'watch' },
  { name: 'Home & Living', icon: 'lamp' },
];
const MAX_QTY = 10;

const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
const categoryUrl = (name) => `/products.html?category=${encodeURIComponent(name)}`;

async function api(url, options = {}) {
  const response = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

/* ---------- cart (kept in the browser, so it works whichever server answers) ---------- */
const Cart = {
  items() {
    try {
      const saved = JSON.parse(localStorage.getItem('cloudcart') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  },
  save(items) {
    try { localStorage.setItem('cloudcart', JSON.stringify(items)); } catch { /* storage blocked */ }
    Cart.badge();
  },
  add(product, quantity = 1) {
    const items = Cart.items();
    const line = items.find((i) => i.productId === product.id);
    if (line) line.quantity = Math.min(MAX_QTY, line.quantity + quantity);
    else items.push({ productId: product.id, name: product.name, price: product.price, imageUrl: product.imageUrl, quantity });
    Cart.save(items);
    toast(`${product.name} added to cart`);
  },
  setQuantity(productId, quantity) {
    Cart.save(Cart.items().map((i) => (i.productId === productId
      ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : i)));
  },
  remove(productId) { Cart.save(Cart.items().filter((i) => i.productId !== productId)); },
  clear() { Cart.save([]); },
  count: () => Cart.items().reduce((n, i) => n + i.quantity, 0),
  total: () => Cart.items().reduce((sum, i) => sum + Math.round(i.price * 100) * i.quantity, 0) / 100,
  badge() { const el = $('#cart-count'); if (el) el.textContent = Cart.count(); },
};

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast text-bg-dark border-0';
  el.innerHTML = `<div class="toast-body">${escapeHtml(message)}</div>`;
  $('#toast-area').append(el);
  el.addEventListener('hidden.bs.toast', () => el.remove());
  if (window.bootstrap) new bootstrap.Toast(el, { delay: 2000 }).show();
}

/* ---------- product cards ---------- */
function stars(rating) {
  const icons = [1, 2, 3, 4, 5].map((n) => {
    const kind = rating >= n - 0.25 ? 'star-fill' : rating >= n - 0.75 ? 'star-half' : 'star';
    return `<i class="bi bi-${kind}"></i>`;
  }).join('');
  return `<span class="stars">${icons}</span> <small class="text-secondary">${Number(rating).toFixed(1)}</small>`;
}

function renderProducts(container, products) {
  container.innerHTML = products.map((p) => `
    <div class="col-sm-6 col-lg-3">
      <div class="card product-card h-100">
        <a href="/product.html?id=${p.id}"><img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}"></a>
        <div class="card-body d-flex flex-column">
          <small class="text-secondary">${escapeHtml(p.category)}</small>
          <a class="fw-semibold text-dark text-decoration-none" href="/product.html?id=${p.id}">${escapeHtml(p.name)}</a>
          <p class="small text-secondary desc my-1">${escapeHtml(p.description)}</p>
          <div>${stars(p.rating)}</div>
          <div class="d-flex justify-content-between align-items-center mt-auto pt-2">
            <span class="price">${money(p.price)}</span>
            <button class="btn btn-sm btn-primary" data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>
              ${p.stock < 1 ? 'Sold out' : 'Add to cart'}</button>
          </div>
        </div>
      </div>
    </div>`).join('');
  container.onclick = (event) => {
    const button = event.target.closest('[data-add]');
    if (button) Cart.add(products.find((p) => p.id === Number(button.dataset.add)));
  };
}

/* ---------- header and footer ---------- */
(function layout() {
  const query = new URLSearchParams(location.search).get('q') || '';
  $('#site-header').innerHTML = `
    <nav class="navbar navbar-expand-lg sticky-top">
      <div class="container">
        <a class="navbar-brand" href="/"><i class="bi bi-cloud-check-fill"></i> CloudCart</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Menu">
          <span class="navbar-toggler-icon"></span></button>
        <div class="collapse navbar-collapse" id="menu">
          <ul class="navbar-nav me-auto">
            ${CATEGORIES.map((c) => `<li class="nav-item"><a class="nav-link" href="${categoryUrl(c.name)}">${escapeHtml(c.name)}</a></li>`).join('')}
            <li class="nav-item"><a class="nav-link" href="/#infrastructure">Server status</a></li>
          </ul>
          <form class="d-flex me-lg-3 my-2 my-lg-0" action="/products.html" role="search">
            <input class="form-control me-2" type="search" name="q" maxlength="100" placeholder="Search products" value="${escapeHtml(query)}">
            <button class="btn btn-outline-secondary" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
          </form>
          <a class="btn btn-primary" href="/cart.html"><i class="bi bi-cart3"></i> Cart <span class="badge text-bg-warning" id="cart-count">0</span></a>
        </div>
      </div>
    </nav>`;
  $('#site-footer').innerHTML = `<div class="container small">CloudCart is a college demonstration project.
    No real payments or deliveries. Running on AWS with Node.js, Express and MySQL.</div>`;
  Cart.badge();
})();
