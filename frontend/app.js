/* ============================================================
   KASIMOB — Frontend App Logic
   ============================================================ */

const API = window.KASIMOB_CONFIG.API_BASE;
const CURRENCY = window.KASIMOB_CONFIG.CURRENCY;
const SHIPPING_FEE = window.KASIMOB_CONFIG.SHIPPING_FEE || 300;

// ==================== STATE ====================
let PRODUCTS = [];
let CURRENT_FILTER = { category: null, subcategory: null, featured: null, search: null };
let CURRENT_SORT = 'newest';
let CART = JSON.parse(localStorage.getItem('kasimob_cart') || '[]');
let CURRENT_PRODUCT = null;
let CURRENT_ORDER = null;
let STK_POLL_INTERVAL = null;

const fmtPrice = n => `${CURRENCY} ${Math.round(Number(n)).toLocaleString('en-KE')}`;

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  createParticles();
  loadProducts();
  updateCartUI();
  setupEvents();
  setTimeout(() => document.getElementById('preloader').classList.add('hidden'), 800);
});

function createParticles() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDuration = (Math.random() * 15 + 10) + 's';
    p.style.animationDelay = Math.random() * 10 + 's';
    p.style.width = p.style.height = (Math.random() * 4 + 2) + 'px';
    container.appendChild(p);
  }
}

function setupEvents() {
  // Category links
  document.querySelectorAll('.cat-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      document.querySelectorAll('.cat-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      const cat = link.dataset.cat;
      const sub = link.dataset.sub;
      const feat = link.dataset.featured;
      CURRENT_FILTER = { category: cat === 'all' ? null : cat, subcategory: sub || null, featured: feat || null, search: null };
      document.getElementById('sectionTitle').textContent = link.textContent;
      loadProducts();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Chip filters
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      applyClientFilter(chip.dataset.filter);
    });
  });

  // Sort
  document.getElementById('sortSelect').addEventListener('change', e => {
    CURRENT_SORT = e.target.value;
    loadProducts();
  });

  // Search
  document.getElementById('searchInput').addEventListener('keypress', e => {
    if (e.key === 'Enter') performSearch();
  });

  // Payment method
  document.querySelectorAll('.pay-method').forEach(m => {
    m.addEventListener('click', () => {
      if (m.dataset.method === 'cod') return;
      document.querySelectorAll('.pay-method').forEach(x => x.classList.remove('active'));
      m.classList.add('active');
    });
  });
}

// ==================== PRODUCTS ====================
async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--gold);"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';

  const params = new URLSearchParams({ sort: CURRENT_SORT, limit: 200 });
  if (CURRENT_FILTER.category) params.set('category', CURRENT_FILTER.category);
  if (CURRENT_FILTER.subcategory) params.set('subcategory', CURRENT_FILTER.subcategory);
  if (CURRENT_FILTER.featured) params.set('featured', '1');
  if (CURRENT_FILTER.search) params.set('search', CURRENT_FILTER.search);

  try {
    const res = await fetch(`${API}/api/products?${params}`);
    const data = await res.json();
    PRODUCTS = data.products;
    renderProducts(PRODUCTS);
  } catch (err) {
    console.error(err);
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--danger);">
      Failed to load products. Please check your backend URL in <code>config.js</code>.<br>
      <small>${err.message}</small>
    </div>`;
  }
}

function renderProducts(items) {
  const grid = document.getElementById('productsGrid');
  if (!items.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--grey);"><i class="fas fa-search fa-3x" style="opacity:0.3;"></i><p style="margin-top:15px;">No products found</p></div>';
    return;
  }
  grid.innerHTML = '';
  items.forEach((p, i) => {
    const discount = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
    const card = document.createElement('div');
    card.className = 'product-card';
    card.style.animationDelay = (i * 0.04) + 's';
    card.innerHTML = `
      <div class="product-image">
        <div class="product-badges">
          ${discount > 0 ? `<span class="badge-tag sale">-${discount}%</span>` : ''}
          ${p.featured ? `<span class="badge-tag">HOT</span>` : ''}
        </div>
        <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/400x400/1a1a1a/d4af37?text=KASIMOB'" />
        <button class="quick-add" title="Add to cart" onclick="event.stopPropagation();quickAdd(${p.id})"><i class="fas fa-plus"></i></button>
      </div>
      <div class="product-info">
        <div class="product-brand">${p.brand || 'Kasimob'}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-rating">
          <span class="stars">★★★★★</span>
          <span style="color:var(--gold);">${p.rating}</span>
          <span class="reviews-count">(${p.reviews})</span>
        </div>
        <div class="product-price">
          <span class="price-current">${fmtPrice(p.price)}</span>
          ${p.old_price ? `<span class="price-old">${fmtPrice(p.old_price)}</span>` : ''}
        </div>
      </div>
    `;
    card.addEventListener('click', () => openProduct(p.id));
    grid.appendChild(card);
  });
}

function applyClientFilter(kind) {
  let items = [...PRODUCTS];
  if (kind === 'sale') items = items.filter(p => p.old_price && p.old_price > p.price);
  else if (kind === 'top') items = items.filter(p => p.rating >= 4.5).sort((a, b) => b.rating - a.rating);
  else if (kind === 'new') items = items.slice(0, 30);
  renderProducts(items);
}

function performSearch() {
  const q = document.getElementById('searchInput').value.trim();
  CURRENT_FILTER.search = q || null;
  document.getElementById('sectionTitle').textContent = q ? `Results for "${q}"` : 'Featured Products';
  loadProducts();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
}

function filterBy(cat, sub) {
  CURRENT_FILTER = { category: cat, subcategory: sub || null, featured: null, search: null };
  document.querySelectorAll('.cat-link').forEach(l => {
    l.classList.toggle('active', l.dataset.cat === cat && (l.dataset.sub || null) === (sub || null));
  });
  loadProducts();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
}

// ==================== PRODUCT MODAL ====================
async function openProduct(id) {
  try {
    const res = await fetch(`${API}/api/products/${id}`);
    const p = await res.json();
    CURRENT_PRODUCT = p;
    const sizes = JSON.parse(p.sizes || '[]');
    const colors = JSON.parse(p.colors || '[]');
    const discount = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;

    const el = document.getElementById('productDetailContent');
    el.innerHTML = `
      <div class="product-detail">
        <div class="product-detail-image">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/600x600/1a1a1a/d4af37?text=KASIMOB'" />
        </div>
        <div class="product-detail-info">
          <div class="brand-tag">${p.brand || 'KASIMOB'}</div>
          <h2>${p.name}</h2>
          <div class="product-rating">
            <span class="stars">★★★★★</span>
            <span style="color:var(--gold);">${p.rating}</span>
            <span class="reviews-count">(${p.reviews} reviews)</span>
          </div>
          <p class="description">${p.description || ''}</p>
          <div class="price-block">
            <span class="main-price">${fmtPrice(p.price)}</span>
            ${p.old_price ? `<span class="old">${fmtPrice(p.old_price)}</span>` : ''}
            ${discount > 0 ? `<span style="color:var(--danger);margin-left:10px;font-weight:bold;">Save ${discount}%</span>` : ''}
          </div>

          ${sizes.length ? `<div class="options-row">
            <label>Size</label>
            <div class="option-buttons" id="sizeOptions">
              ${sizes.map((s, i) => `<button class="option-btn ${i === 0 ? 'active' : ''}" onclick="selectOption('size', this, '${s}')">${s}</button>`).join('')}
            </div>
          </div>` : ''}

          ${colors.length ? `<div class="options-row">
            <label>Color</label>
            <div class="option-buttons" id="colorOptions">
              ${colors.map((c, i) => `<button class="option-btn ${i === 0 ? 'active' : ''}" onclick="selectOption('color', this, '${c}')">${c}</button>`).join('')}
            </div>
          </div>` : ''}

          <div class="options-row">
            <label>Quantity</label>
            <div class="qty-selector">
              <button class="qty-btn" onclick="changeQty(-1)">−</button>
              <span class="qty-value" id="qtyValue">1</span>
              <button class="qty-btn" onclick="changeQty(1)">+</button>
              <span style="color:var(--grey);font-size:13px;margin-left:10px;">${p.stock} in stock</span>
            </div>
          </div>

          <div style="display:flex; gap:10px; margin-top:20px;">
            <button class="btn-primary" onclick="addToCartFromModal()"><i class="fas fa-shopping-bag"></i> Add to Cart</button>
            <button class="btn-secondary" onclick="buyNow()"><i class="fas fa-bolt"></i> Buy Now</button>
          </div>
        </div>
      </div>
    `;
    // Set defaults
    CURRENT_PRODUCT._selectedSize = sizes[0] || null;
    CURRENT_PRODUCT._selectedColor = colors[0] || null;
    CURRENT_PRODUCT._qty = 1;
    document.getElementById('productModal').classList.add('active');
  } catch (err) {
    showToast('Failed to load product', 'error');
  }
}

function selectOption(type, btn, value) {
  btn.parentElement.querySelectorAll('.option-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (type === 'size') CURRENT_PRODUCT._selectedSize = value;
  if (type === 'color') CURRENT_PRODUCT._selectedColor = value;
}

function changeQty(delta) {
  CURRENT_PRODUCT._qty = Math.max(1, Math.min(CURRENT_PRODUCT.stock, CURRENT_PRODUCT._qty + delta));
  document.getElementById('qtyValue').textContent = CURRENT_PRODUCT._qty;
}

function addToCartFromModal() {
  addToCart(CURRENT_PRODUCT, CURRENT_PRODUCT._qty, CURRENT_PRODUCT._selectedSize, CURRENT_PRODUCT._selectedColor);
  closeProductModal();
}

function buyNow() {
  addToCart(CURRENT_PRODUCT, CURRENT_PRODUCT._qty, CURRENT_PRODUCT._selectedSize, CURRENT_PRODUCT._selectedColor);
  closeProductModal();
  setTimeout(openCart, 300);
}

function quickAdd(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  const sizes = JSON.parse(p.sizes || '[]');
  const colors = JSON.parse(p.colors || '[]');
  addToCart(p, 1, sizes[0] || null, colors[0] || null);
}

function closeProductModal() { document.getElementById('productModal').classList.remove('active'); }

// ==================== CART ====================
function addToCart(product, qty, size, color) {
  const key = `${product.id}-${size || ''}-${color || ''}`;
  const existing = CART.find(x => x._key === key);
  if (existing) {
    existing.quantity = Math.min(product.stock, existing.quantity + qty);
  } else {
    CART.push({
      _key: key,
      id: product.id, name: product.name, price: product.price, image: product.image,
      quantity: qty, size, color, stock: product.stock
    });
  }
  saveCart();
  updateCartUI();
  showToast(`Added to cart: ${product.name}`, 'success');
  // Animate badge
  const badge = document.getElementById('cartBadge');
  badge.style.animation = 'none'; void badge.offsetWidth; badge.style.animation = 'badgePop 0.4s';
}

function saveCart() { localStorage.setItem('kasimob_cart', JSON.stringify(CART)); }

function updateCartUI() {
  const totalItems = CART.reduce((s, x) => s + x.quantity, 0);
  document.getElementById('cartBadge').textContent = totalItems;
  document.getElementById('cartBadge').style.display = totalItems > 0 ? 'flex' : 'none';

  const body = document.getElementById('cartBody');
  const summary = document.getElementById('cartSummary');
  const checkoutBtn = document.getElementById('checkoutBtn');

  if (!CART.length) {
    body.innerHTML = `<div class="empty-cart">
      <div class="empty-cart-icon"><i class="fas fa-shopping-bag"></i></div>
      <p>Your cart is empty</p>
      <p style="font-size:13px;margin-top:5px;">Browse our collection and add items!</p>
    </div>`;
    summary.style.display = 'none';
    checkoutBtn.disabled = true;
    return;
  }

  body.innerHTML = CART.map((item, i) => `
    <div class="cart-item">
      <img src="${item.image}" onerror="this.src='https://via.placeholder.com/70/1a1a1a/d4af37?text=K'" />
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <div class="meta">${[item.size, item.color].filter(Boolean).join(' • ') || '—'}</div>
        <div class="price">${fmtPrice(item.price)}</div>
        <div class="qty-controls">
          <button onclick="updateCartItem(${i}, -1)">−</button>
          <span style="color:var(--white);font-size:13px;">${item.quantity}</span>
          <button onclick="updateCartItem(${i}, 1)">+</button>
        </div>
      </div>
      <button class="remove-btn" onclick="removeCartItem(${i})"><i class="fas fa-trash"></i></button>
    </div>
  `).join('');

  const subtotal = CART.reduce((s, x) => s + x.price * x.quantity, 0);
  const shipping = subtotal >= 5000 ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  document.getElementById('sumSubtotal').textContent = fmtPrice(subtotal);
  document.getElementById('sumShipping').textContent = shipping === 0 ? 'FREE 🎉' : fmtPrice(shipping);
  document.getElementById('sumTotal').textContent = fmtPrice(total);
  summary.style.display = 'block';
  checkoutBtn.disabled = false;
}

function updateCartItem(index, delta) {
  const item = CART[index];
  item.quantity = Math.max(0, Math.min(item.stock || 99, item.quantity + delta));
  if (item.quantity === 0) CART.splice(index, 1);
  saveCart();
  updateCartUI();
}

function removeCartItem(index) {
  CART.splice(index, 1);
  saveCart();
  updateCartUI();
}

function openCart() { document.getElementById('cartDrawer').classList.add('open'); }
function closeCart() { document.getElementById('cartDrawer').classList.remove('open'); }

// ==================== CHECKOUT ====================
function openCheckout() {
  if (!CART.length) return;
  closeCart();
  const subtotal = CART.reduce((s, x) => s + x.price * x.quantity, 0);
  const shipping = subtotal >= 5000 ? 0 : SHIPPING_FEE;
  document.getElementById('chkTotal').textContent = fmtPrice(subtotal + shipping);
  goToStep(1);
  document.getElementById('checkoutModal').classList.add('active');
}

function closeCheckout() {
  document.getElementById('checkoutModal').classList.remove('active');
  if (STK_POLL_INTERVAL) { clearInterval(STK_POLL_INTERVAL); STK_POLL_INTERVAL = null; }
}

function goToStep(n) {
  document.getElementById('checkoutStep1').style.display = n === 1 ? 'block' : 'none';
  document.getElementById('checkoutStep2').style.display = n === 2 ? 'block' : 'none';
  document.getElementById('checkoutStep3').style.display = n === 3 ? 'block' : 'none';
  ['step-1', 'step-2', 'step-3'].forEach((id, i) => {
    const el = document.getElementById(id);
    el.classList.remove('active', 'done');
    if (i + 1 < n) el.classList.add('done');
    else if (i + 1 === n) el.classList.add('active');
  });

  if (n === 2) {
    // Validate step 1
    const name = document.getElementById('chkName').value.trim();
    const phone = document.getElementById('chkPhone').value.trim();
    const addr = document.getElementById('chkAddress').value.trim();
    const city = document.getElementById('chkCity').value.trim();
    if (!name || !phone || !addr || !city) {
      showToast('Please fill all required fields', 'error');
      goToStep(1);
      return;
    }
  }
}

async function submitOrder() {
  const payBtn = document.getElementById('payNowBtn');
  payBtn.disabled = true;
  payBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

  const data = {
    customer_name: document.getElementById('chkName').value.trim(),
    customer_phone: document.getElementById('chkPhone').value.trim(),
    customer_email: document.getElementById('chkEmail').value.trim(),
    shipping_address: document.getElementById('chkAddress').value.trim(),
    city: document.getElementById('chkCity').value.trim(),
    notes: document.getElementById('chkNotes').value.trim(),
    shipping_fee: CART.reduce((s, x) => s + x.price * x.quantity, 0) >= 5000 ? 0 : SHIPPING_FEE,
    items: CART.map(x => ({ id: x.id, quantity: x.quantity, size: x.size, color: x.color }))
  };

  try {
    // 1) Create order
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.error || 'Order creation failed');
    CURRENT_ORDER = result.order;

    // 2) Initiate STK Push
    goToStep(3);
    document.getElementById('stkOrderNum').textContent = CURRENT_ORDER.order_number;

    const stkRes = await fetch(`${API}/api/mpesa/stkpush`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: data.customer_phone,
        amount: CURRENT_ORDER.total,
        order_id: CURRENT_ORDER.id
      })
    });
    const stkResult = await stkRes.json();
    if (!stkResult.success) throw new Error(stkResult.error || 'STK Push failed');

    // 3) Poll for status
    const checkoutId = stkResult.data.CheckoutRequestID;
    let attempts = 0;
    STK_POLL_INTERVAL = setInterval(async () => {
      attempts++;
      try {
        const st = await fetch(`${API}/api/mpesa/status/${checkoutId}`).then(r => r.json());
        if (st.order && st.order.payment_status === 'paid') {
          clearInterval(STK_POLL_INTERVAL);
          showSuccess(st.order);
        } else if (st.order && st.order.payment_status === 'failed') {
          clearInterval(STK_POLL_INTERVAL);
          showFailed('Payment was cancelled or failed on your phone.');
        } else if (attempts > 30) { // ~2.5min timeout
          clearInterval(STK_POLL_INTERVAL);
          showFailed('Payment timed out. If you paid, your order will still be processed.');
        }
      } catch (e) { /* keep polling */ }
    }, 5000);

  } catch (err) {
    console.error(err);
    showToast(err.message || 'Order failed', 'error');
    payBtn.disabled = false;
    payBtn.innerHTML = '<i class="fas fa-mobile-alt"></i> Pay via M-Pesa';
    goToStep(2);
  }
}

function showSuccess(order) {
  const el = document.getElementById('stkStatus');
  el.className = 'stk-status success';
  el.innerHTML = `
    <div style="font-size:60px; color:var(--success); margin-bottom:15px;"><i class="fas fa-check-circle"></i></div>
    <h3 style="color:var(--success); margin-bottom:10px;">Payment Successful! 🎉</h3>
    <p style="color:var(--grey-light);">Your order has been confirmed and will be delivered soon.</p>
    <div style="margin:20px 0; padding:15px; background:rgba(0,0,0,0.4); border-radius:10px;">
      <p style="color:var(--gold);"><strong>Order #:</strong> ${order.order_number}</p>
      <p style="color:var(--gold-light); margin-top:5px;"><strong>Total:</strong> ${fmtPrice(order.total)}</p>
    </div>
    <button class="btn-primary" onclick="finishCheckout()">Continue Shopping</button>
  `;
  // Clear cart on success
  CART = []; saveCart(); updateCartUI();
}

function showFailed(msg) {
  const el = document.getElementById('stkStatus');
  el.className = 'stk-status failed';
  el.innerHTML = `
    <div style="font-size:60px; color:var(--danger); margin-bottom:15px;"><i class="fas fa-times-circle"></i></div>
    <h3 style="color:var(--danger);">Payment Failed</h3>
    <p style="color:var(--grey-light); margin-top:10px;">${msg}</p>
    <div style="display:flex; gap:10px; margin-top:20px; justify-content:center;">
      <button class="btn-secondary" onclick="closeCheckout()">Close</button>
      <button class="btn-primary" onclick="goToStep(2)">Try Again</button>
    </div>
  `;
}

function finishCheckout() {
  closeCheckout();
  showToast('Thank you for shopping with KASIMOB!', 'success');
}

// ==================== ADMIN ====================
function openAdminLogin() {
  const token = localStorage.getItem('kasimob_admin_token');
  if (token) {
    // Try to open panel directly
    verifyAndOpenAdmin(token);
  } else {
    document.getElementById('adminLoginModal').classList.add('active');
    setTimeout(() => document.getElementById('adminPass').focus(), 300);
  }
}

function closeAdminLogin() { document.getElementById('adminLoginModal').classList.remove('active'); }

async function adminLogin() {
  const pass = document.getElementById('adminPass').value;
  if (!pass) return;
  try {
    const res = await fetch(`${API}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pass })
    });
    const data = await res.json();
    if (!data.success) return showToast(data.error || 'Login failed', 'error');
    localStorage.setItem('kasimob_admin_token', data.token);
    closeAdminLogin();
    showToast('Welcome, Admin!', 'success');
    window.location.href = 'admin.html';
  } catch (err) {
    showToast('Login failed', 'error');
  }
}

async function verifyAndOpenAdmin(token) {
  try {
    const res = await fetch(`${API}/api/admin/verify`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) window.location.href = 'admin.html';
    else { localStorage.removeItem('kasimob_admin_token'); openAdminLogin(); }
  } catch { openAdminLogin(); }
}

// ==================== TRACK ORDER ====================
function openTrackOrder() { document.getElementById('trackOrderModal').classList.add('active'); }
function closeTrackOrder() { document.getElementById('trackOrderModal').classList.remove('active'); }

async function trackOrder() {
  const num = document.getElementById('trackOrderNum').value.trim();
  if (!num) return;
  const el = document.getElementById('trackResult');
  el.innerHTML = '<i class="fas fa-spinner fa-spin" style="color:var(--gold);"></i>';
  try {
    const res = await fetch(`${API}/api/orders/track/${num}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    const statusColor = { paid: 'var(--success)', pending: 'var(--gold)', failed: 'var(--danger)', processing: '#3498db' };
    el.innerHTML = `
      <div style="background:rgba(0,0,0,0.4); padding:15px; border-radius:10px; text-align:left;">
        <p style="color:var(--gold);"><strong>${data.order_number}</strong></p>
        <p style="color:var(--grey-light); font-size:13px; margin-top:5px;">${data.customer_name}</p>
        <p style="color:var(--white); margin-top:10px;"><strong>Total:</strong> ${fmtPrice(data.total)}</p>
        <p style="margin-top:10px;">
          <span style="background:${statusColor[data.payment_status] || '#666'}; color:#fff; padding:4px 10px; border-radius:12px; font-size:12px;">
            Payment: ${data.payment_status.toUpperCase()}
          </span>
          <span style="background:${statusColor[data.order_status] || '#666'}; color:#fff; padding:4px 10px; border-radius:12px; font-size:12px; margin-left:5px;">
            Order: ${data.order_status.toUpperCase()}
          </span>
        </p>
      </div>
    `;
  } catch (err) {
    el.innerHTML = `<p style="color:var(--danger);">Order not found</p>`;
  }
}

// ==================== TOAST ====================
function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icon = type === 'success' ? 'fa-check-circle green' : type === 'error' ? 'fa-exclamation-circle red' : 'fa-info-circle gold';
  t.innerHTML = `<i class="fas ${icon} icon"></i><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.style.animation = 'toastIn 0.4s reverse'; setTimeout(() => t.remove(), 400); }, 3500);
}
