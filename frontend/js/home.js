'use strict';
$('#category-tiles').innerHTML = CATEGORIES.map((c) => `
  <div class="col-6 col-md-3"><a class="category-tile" href="${categoryUrl(c.name)}">
    <i class="bi bi-${c.icon}"></i>${escapeHtml(c.name)}</a></div>`).join('');

api('/api/products')
  .then((products) => renderProducts($('#featured'), [...products].sort((a, b) => b.rating - a.rating).slice(0, 8)))
  .catch((error) => { $('#featured').innerHTML = `<div class="alert alert-danger">${escapeHtml(error.message)}</div>`; });
