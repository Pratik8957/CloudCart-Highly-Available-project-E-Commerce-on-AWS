'use strict';
(async () => {
  const id = new URLSearchParams(location.search).get('id') || '';
  try {
    const p = await api(`/api/products/${encodeURIComponent(id)}`);
    document.title = `${p.name} | CloudCart`;
    $('#detail').className = '';
    $('#detail').innerHTML = `
      <div class="row g-4">
        <div class="col-md-6"><img class="detail-img" src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}"></div>
        <div class="col-md-6">
          <a href="${categoryUrl(p.category)}">${escapeHtml(p.category)}</a>
          <h1 class="h2">${escapeHtml(p.name)}</h1>
          <div>${stars(p.rating)}</div>
          <p class="price fs-3 my-3">${money(p.price)}</p>
          <p>${escapeHtml(p.description)}</p>
          <p class="${p.stock > 0 ? 'text-success' : 'text-danger'}">${p.stock > 0 ? `In stock (${p.stock})` : 'Sold out'}</p>
          <div class="d-flex gap-2">
            <input type="number" class="form-control w-auto" id="qty" value="1" min="1" max="${MAX_QTY}">
            <button class="btn btn-primary" id="add" ${p.stock < 1 ? 'disabled' : ''}>Add to cart</button>
            <a class="btn btn-outline-secondary" href="/cart.html">Go to cart</a>
          </div>
        </div>
      </div>`;
    $('#add').addEventListener('click', () => {
      const quantity = Math.max(1, Math.min(MAX_QTY, Math.floor(Number($('#qty').value)) || 1));
      Cart.add(p, quantity);
    });
    const related = await api(`/api/products?category=${encodeURIComponent(p.category)}`);
    renderProducts($('#related'), related.filter((r) => r.id !== p.id));
  } catch (error) {
    $('#detail').textContent = error.message;
  }
})();
