/* ============================================================
   KASIMOB — Admin Panel Logic
   ============================================================ */
const API = window.KASIMOB_CONFIG.API_BASE;
const CURRENCY = window.KASIMOB_CONFIG.CURRENCY;
const fmtPrice = n => `${CURRENCY} ${Math.round(Number(n || 0)).toLocaleString('en-KE')}`;

let TOKEN = localStorage.getItem('kasimob_admin_token');
let EDITING_PRODUCT_ID = null;

function authHeaders() { return { 'Authorization': `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }; }

// Auth check
if (!TOKEN) location.href = 'index.html';

document.addEventListener('DOMContentLoaded', async () => {
  // Verify token
  try {
    const r = await fetch(`${API}/api/admin/verify`, { headers: authHeaders() });
    if (!r.ok) { localStorage.removeItem('kasimob_admin_token'); location.href = 'index.html'; return; }
  } catch { location.href = 'index.html'; return; }

  setupTabs();
  loadDashboard();

  document.getElementById('orderSearch')?.addEventListener('input', e => filterTable('ordersTable', e.target.value));
  document.getElementById('productSearch')?.addEventListener('input', e => filterTable('productsTable', e.target.value));
});

function setupTabs() {
  document.querySelectorAll('.tab-link').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.tab-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      link.classList.add('active');
      const tab = link.dataset.tab;
      document.getElementById('tab-' + tab).classList.add('active');
      const titles = {
        dashboard: '<i class="fas fa-chart-line"></i> Dashboard',
        orders: '<i class="fas fa-box"></i> Orders',
        products: '<i class="fas fa-tshirt"></i> Products',
        customers: '<i class="fas fa-users"></i> Customers',
        'add-product': '<i class="fas fa-plus-circle"></i> Add / Edit Product'
      };
      document.getElementById('pageTitle').innerHTML = titles[tab] || tab;

      if (tab === 'dashboard') loadDashboard();
      if (tab === 'orders') loadOrders();
      if (tab === 'products') loadProducts();
      if (tab === 'customers') loadCustomers();
      if (tab === 'add-product' && !EDITING_PRODUCT_ID) clearProductForm();
    });
  });
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  try {
    const r = await fetch(`${API}/api/admin/stats`, { headers: authHeaders() });
    const s = await r.json();

    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card"><div class="icon"><i class="fas fa-shopping-bag"></i></div><div class="value">${s.totalOrders}</div><div class="label">Total Orders</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-check-circle"></i></div><div class="value">${s.paidOrders}</div><div class="label">Paid Orders</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-clock"></i></div><div class="value">${s.pendingOrders}</div><div class="label">Pending Orders</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-coins"></i></div><div class="value" style="font-size:22px;">${fmtPrice(s.totalRevenue)}</div><div class="label">Revenue</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-users"></i></div><div class="value">${s.totalCustomers}</div><div class="label">Customers</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-boxes"></i></div><div class="value">${s.totalProducts}</div><div class="label">Products</div></div>
      <div class="stat-card"><div class="icon"><i class="fas fa-exclamation-triangle"></i></div><div class="value">${s.lowStock}</div><div class="label">Low Stock</div></div>
    `;

    // Sales chart
    const chart = document.getElementById('salesChart');
    if (s.salesByDay && s.salesByDay.length) {
      const maxRev = Math.max(...s.salesByDay.map(d => d.revenue), 1);
      chart.innerHTML = s.salesByDay.map(d => `
        <div class="bar" style="height: ${(d.revenue / maxRev * 100)}%">
          <span class="bar-value">${fmtPrice(d.revenue)}</span>
          <span class="bar-label">${new Date(d.day).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' })}</span>
        </div>
      `).join('');
    } else {
      chart.innerHTML = '<p style="color:var(--grey); text-align:center; padding: 60px;">No sales data yet</p>';
    }

    // Top products
    document.getElementById('topProducts').innerHTML = s.topProducts.length ? s.topProducts.map(p => `
      <div style="display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid rgba(255,255,255,0.05);">
        <img src="${p.image}" style="width:45px;height:45px;border-radius:8px;object-fit:cover;" onerror="this.src='https://via.placeholder.com/45'" />
        <div style="flex:1;">
          <div style="color:var(--white); font-size:13px;">${p.name}</div>
          <div style="color:var(--gold); font-size:12px;">${fmtPrice(p.price)} • ${p.reviews} reviews</div>
        </div>
      </div>
    `).join('') : '<p style="color:var(--grey);">No products</p>';

    // Recent orders
    document.getElementById('recentOrders').innerHTML = renderOrdersTable(s.recentOrders);

  } catch (err) {
    showToast('Failed to load stats', 'error');
    console.error(err);
  }
}

// ==================== ORDERS ====================
async function loadOrders() {
  try {
    const r = await fetch(`${API}/api/orders?limit=500`, { headers: authHeaders() });
    const data = await r.json();
    const table = document.getElementById('ordersTable');
    table.innerHTML = `
      <thead>
        <tr>
          <th>Order #</th><th>Customer</th><th>Phone</th><th>Total</th>
          <th>Payment</th><th>Status</th><th>Date</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.orders.map(o => `
          <tr>
            <td style="color:var(--gold);"><strong>${o.order_number}</strong></td>
            <td>${o.customer_name}</td>
            <td>${o.customer_phone}</td>
            <td style="color:var(--gold);">${fmtPrice(o.total)}</td>
            <td><span class="status-tag status-${o.payment_status}">${o.payment_status}</span></td>
            <td><span class="status-tag status-${o.order_status}">${o.order_status}</span></td>
            <td style="color:var(--grey); font-size:12px;">${new Date(o.created_at).toLocaleDateString()}</td>
            <td>
              <button class="action-btn" onclick="viewOrder(${o.id})"><i class="fas fa-eye"></i></button>
              <select onchange="updateOrderStatus(${o.id}, this.value)" style="background:transparent;color:var(--gold);border:1px solid var(--gold);border-radius:6px;padding:3px 6px;font-size:11px;">
                <option value="">Set Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </td>
          </tr>
        `).join('') || '<tr><td colspan="8" style="text-align:center; padding: 30px; color:var(--grey);">No orders yet</td></tr>'}
      </tbody>
    `;
  } catch (err) { showToast('Failed to load orders', 'error'); }
}

function renderOrdersTable(orders) {
  if (!orders || !orders.length) return '<p style="color:var(--grey); text-align:center; padding:20px;">No recent orders</p>';
  return `<table class="admin-table">
    <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
    <tbody>${orders.map(o => `
      <tr>
        <td style="color:var(--gold);">${o.order_number}</td>
        <td>${o.customer_name}</td>
        <td>${fmtPrice(o.total)}</td>
        <td><span class="status-tag status-${o.payment_status}">${o.payment_status}</span></td>
        <td style="color:var(--grey); font-size:12px;">${new Date(o.created_at).toLocaleString()}</td>
      </tr>
    `).join('')}</tbody>
  </table>`;
}

async function viewOrder(id) {
  const r = await fetch(`${API}/api/orders/${id}`, { headers: authHeaders() });
  const o = await r.json();
  const items = JSON.parse(o.items || '[]');
  alert(`Order ${o.order_number}\n\nCustomer: ${o.customer_name}\nPhone: ${o.customer_phone}\nEmail: ${o.customer_email || 'N/A'}\nAddress: ${o.shipping_address || 'N/A'}, ${o.city || ''}\n\nItems:\n${items.map(i => `  • ${i.name} x${i.quantity} = ${fmtPrice(i.line_total)}${i.size ? ` (${i.size})` : ''}${i.color ? ` [${i.color}]` : ''}`).join('\n')}\n\nSubtotal: ${fmtPrice(o.subtotal)}\nShipping: ${fmtPrice(o.shipping_fee)}\nTotal: ${fmtPrice(o.total)}\n\nMPesa Receipt: ${o.mpesa_receipt || 'N/A'}\nPayment: ${o.payment_status}\nOrder: ${o.order_status}`);
}

async function updateOrderStatus(id, status) {
  if (!status) return;
  try {
    await fetch(`${API}/api/orders/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ order_status: status })
    });
    showToast('Order updated', 'success');
    loadOrders();
  } catch { showToast('Update failed', 'error'); }
}

// ==================== PRODUCTS ====================
async function loadProducts() {
  const r = await fetch(`${API}/api/products?limit=500`);
  const data = await r.json();
  const table = document.getElementById('productsTable');
  table.innerHTML = `
    <thead>
      <tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th></tr>
    </thead>
    <tbody>
      ${data.products.map(p => `
        <tr>
          <td><img src="${p.image}" onerror="this.src='https://via.placeholder.com/40'" /></td>
          <td>
            <div style="color:var(--white); font-size:13px;">${p.name}</div>
            <div style="color:var(--grey); font-size:11px;">${p.sku || ''}</div>
          </td>
          <td style="color:var(--gold-light);">${p.category} / ${p.subcategory || '-'}</td>
          <td style="color:var(--gold);">${fmtPrice(p.price)}</td>
          <td style="color:${p.stock < 10 ? 'var(--danger)' : 'var(--white)'};">${p.stock}</td>
          <td>★ ${p.rating}</td>
          <td>
            <button class="action-btn" onclick="editProduct(${p.id})"><i class="fas fa-edit"></i></button>
            <button class="action-btn danger" onclick="deleteProduct(${p.id})"><i class="fas fa-trash"></i></button>
          </td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

async function editProduct(id) {
  const r = await fetch(`${API}/api/products/${id}`);
  const p = await r.json();
  EDITING_PRODUCT_ID = id;
  document.getElementById('np-name').value = p.name;
  document.getElementById('np-brand').value = p.brand || '';
  document.getElementById('np-category').value = p.category;
  document.getElementById('np-subcategory').value = p.subcategory || 'unisex';
  document.getElementById('np-price').value = p.price;
  document.getElementById('np-oldprice').value = p.old_price || '';
  document.getElementById('np-stock').value = p.stock;
  document.getElementById('np-image').value = p.image;
  document.getElementById('np-description').value = p.description || '';
  document.getElementById('np-sizes').value = (JSON.parse(p.sizes || '[]')).join(', ');
  document.getElementById('np-colors').value = (JSON.parse(p.colors || '[]')).join(', ');
  document.getElementById('np-featured').checked = !!p.featured;
  document.getElementById('saveBtnText').textContent = 'Update Product';
  document.querySelector('[data-tab="add-product"]').click();
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  await fetch(`${API}/api/products/${id}`, { method: 'DELETE', headers: authHeaders() });
  showToast('Product deleted', 'success');
  loadProducts();
}

async function saveProduct() {
  const payload = {
    name: document.getElementById('np-name').value.trim(),
    brand: document.getElementById('np-brand').value.trim(),
    category: document.getElementById('np-category').value,
    subcategory: document.getElementById('np-subcategory').value,
    price: Number(document.getElementById('np-price').value),
    old_price: Number(document.getElementById('np-oldprice').value) || null,
    stock: Number(document.getElementById('np-stock').value) || 0,
    image: document.getElementById('np-image').value.trim(),
    description: document.getElementById('np-description').value.trim(),
    sizes: document.getElementById('np-sizes').value.split(',').map(s => s.trim()).filter(Boolean),
    colors: document.getElementById('np-colors').value.split(',').map(s => s.trim()).filter(Boolean),
    featured: document.getElementById('np-featured').checked
  };

  if (!payload.name || !payload.price || !payload.category) {
    return showToast('Name, price and category are required', 'error');
  }

  const url = EDITING_PRODUCT_ID ? `${API}/api/products/${EDITING_PRODUCT_ID}` : `${API}/api/products`;
  const method = EDITING_PRODUCT_ID ? 'PUT' : 'POST';

  try {
    const r = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(payload) });
    const data = await r.json();
    if (data.error) throw new Error(data.error);
    showToast(EDITING_PRODUCT_ID ? 'Product updated ✓' : 'Product created ✓', 'success');
    clearProductForm();
    EDITING_PRODUCT_ID = null;
    document.querySelector('[data-tab="products"]').click();
  } catch (err) {
    showToast(err.message || 'Save failed', 'error');
  }
}

function clearProductForm() {
  ['np-name', 'np-brand', 'np-price', 'np-oldprice', 'np-stock', 'np-image', 'np-description', 'np-sizes', 'np-colors'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('np-brand').value = 'Kasimob';
  document.getElementById('np-stock').value = 100;
  document.getElementById('np-featured').checked = false;
  document.getElementById('saveBtnText').textContent = 'Save Product';
  EDITING_PRODUCT_ID = null;
}

// ==================== CUSTOMERS ====================
async function loadCustomers() {
  const r = await fetch(`${API}/api/admin/customers`, { headers: authHeaders() });
  const data = await r.json();
  document.getElementById('customersTable').innerHTML = `
    <thead>
      <tr><th>Name</th><th>Phone</th><th>Email</th><th>City</th><th>Orders</th><th>Spent</th><th>Since</th></tr>
    </thead>
    <tbody>
      ${data.customers.map(c => `
        <tr>
          <td style="color:var(--white);">${c.full_name}</td>
          <td>${c.phone}</td>
          <td style="color:var(--grey-light);">${c.email || '-'}</td>
          <td>${c.city || '-'}</td>
          <td style="color:var(--gold);"><strong>${c.total_orders}</strong></td>
          <td style="color:var(--gold);">${fmtPrice(c.total_spent)}</td>
          <td style="color:var(--grey); font-size:12px;">${new Date(c.created_at).toLocaleDateString()}</td>
        </tr>
      `).join('') || '<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--grey);">No customers yet</td></tr>'}
    </tbody>
  `;
}

// ==================== UTILS ====================
function filterTable(id, query) {
  const q = query.toLowerCase();
  document.querySelectorAll(`#${id} tbody tr`).forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

function logout() {
  if (!confirm('Logout of admin panel?')) return;
  localStorage.removeItem('kasimob_admin_token');
  location.href = 'index.html';
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icon = type === 'success' ? 'fa-check-circle green' : type === 'error' ? 'fa-exclamation-circle red' : 'fa-info-circle gold';
  t.innerHTML = `<i class="fas ${icon} icon"></i><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastIn 0.4s reverse'; setTimeout(() => t.remove(), 400); }, 3500);
}
