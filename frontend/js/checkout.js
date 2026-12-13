'use strict';
const items = Cart.items();
const form = $('#checkout-form');
const button = $('#place-order');

$('#summary').innerHTML = items.length ? `
  <h2 class="h5">Order summary</h2>
  ${items.map((i) => `<div class="d-flex justify-content-between"><span>${escapeHtml(i.name)} x ${i.quantity}</span><span>${money(i.price * i.quantity)}</span></div>`).join('')}
  <hr><div class="d-flex justify-content-between price"><span>Total</span><span>${money(Cart.total())}</span></div>`
  : 'Your cart is empty. <a href="/products.html">Browse products</a>';
button.disabled = !items.length;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  form.classList.add('was-validated');
  if (!form.checkValidity() || !items.length) return;

  button.disabled = true;
  $('#order-error').classList.add('d-none');
  try {
    const order = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: $('#name').value,
        customerEmail: $('#email').value,
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      }),
    });
    Cart.clear();
    location.href = `/success.html?order=${encodeURIComponent(order.id)}`;
  } catch (error) {
    $('#order-error').textContent = error.message;
    $('#order-error').classList.remove('d-none');
    button.disabled = false;
  }
});
