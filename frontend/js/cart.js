'use strict';
function renderCart() {
  const items = Cart.items();
  if (!items.length) {
    $('#cart').innerHTML = '<div class="card card-body text-center">Your cart is empty.<div><a class="btn btn-primary mt-3" href="/products.html">Start shopping</a></div></div>';
    return;
  }
  $('#cart').innerHTML = `
    <div class="card card-body">
      ${items.map((i) => `
        <div class="d-flex flex-wrap align-items-center gap-3 border-bottom py-3">
          <img class="cart-img" src="${escapeHtml(i.imageUrl)}" alt="">
          <div class="flex-grow-1"><div class="fw-semibold">${escapeHtml(i.name)}</div><div class="text-secondary">${money(i.price)}</div></div>
          <div class="btn-group" role="group" aria-label="Quantity">
            <button class="btn btn-outline-secondary" data-id="${i.productId}" data-action="dec">-</button>
            <span class="btn btn-outline-secondary disabled">${i.quantity}</span>
            <button class="btn btn-outline-secondary" data-id="${i.productId}" data-action="inc">+</button>
          </div>
          <strong>${money(i.price * i.quantity)}</strong>
          <button class="btn btn-link text-danger" data-id="${i.productId}" data-action="remove">Remove</button>
        </div>`).join('')}
      <div class="d-flex justify-content-between align-items-center pt-3">
        <span class="price">Total: ${money(Cart.total())}</span>
        <a class="btn btn-primary btn-lg" href="/checkout.html">Proceed to checkout</a>
      </div>
    </div>`;
}

$('#cart').addEventListener('click', (event) => {
  const { action, id } = event.target.dataset;
  if (!action) return;
  const productId = Number(id);
  const line = Cart.items().find((i) => i.productId === productId);
  if (action === 'remove') Cart.remove(productId);
  else if (line) Cart.setQuantity(productId, line.quantity + (action === 'inc' ? 1 : -1));
  renderCart();
});

renderCart();
