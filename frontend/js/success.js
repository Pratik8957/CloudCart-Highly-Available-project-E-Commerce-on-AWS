'use strict';
(async () => {
  const id = new URLSearchParams(location.search).get('order') || '';
  try {
    const order = await api(`/api/orders/${encodeURIComponent(id)}`);
    $('#confirmation').innerHTML = `
      <div class="display-4 text-success"><i class="bi bi-check-circle-fill"></i></div>
      <h1 class="h3">Thank you, ${escapeHtml(order.customerName)}!</h1>
      <p>Your demo order has been saved in the database.</p>
      <p class="small text-secondary">Order ID: ${escapeHtml(order.id)}<br>Status: ${escapeHtml(order.status)}</p>
      <ul class="list-group text-start mb-3">
        ${order.items.map((i) => `<li class="list-group-item d-flex justify-content-between">
          <span>${escapeHtml(i.product.name)} x ${i.quantity}</span><span>${money(i.price * i.quantity)}</span></li>`).join('')}
        <li class="list-group-item d-flex justify-content-between fw-bold"><span>Total</span><span>${money(order.totalAmount)}</span></li>
      </ul>
      <a class="btn btn-primary" href="/">Continue shopping</a>`;
  } catch (error) {
    $('#confirmation').textContent = error.message;
  }
})();
