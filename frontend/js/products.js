'use strict';
const params = new URLSearchParams(location.search);
const q = (params.get('q') || '').trim();
const category = params.get('category') || '';

$('#filters').innerHTML = [{ name: '' }, ...CATEGORIES].map((c) => `
  <a class="btn btn-sm ${c.name === category && !q ? 'btn-primary' : 'btn-outline-secondary'}"
     href="${c.name ? categoryUrl(c.name) : '/products.html'}">${escapeHtml(c.name || 'All')}</a>`).join('');
$('#list-title').textContent = q ? `Search results for "${q}"` : category || 'All products';

const url = q
  ? `/api/products/search?q=${encodeURIComponent(q)}`
  : `/api/products${category ? `?category=${encodeURIComponent(category)}` : ''}`;

api(url)
  .then((products) => {
    $('#status').textContent = products.length ? '' : 'No products matched your search.';
    renderProducts($('#grid'), products);
  })
  .catch((error) => { $('#status').textContent = error.message; });
