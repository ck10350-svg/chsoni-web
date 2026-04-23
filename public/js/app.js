// ============================================
// Agent 3 & 4: CHSONI — Main Application Logic
// Handles routing, API calls, UI rendering
// ============================================

const API_BASE = '/api';

// --- State ---
let currentCategory = 'All';
let currentSearch = '';
let currentSort = '';
let selectedProduct = null;
let selectedSize = '';
let selectedColor = '';
let quantity = 1;

// --- DOM Elements ---
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// --- API Helpers ---
async function api(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    return await res.json();
  } catch (err) {
    console.error('API Error:', err);
    return { success: false, message: 'Network error' };
  }
}

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initSearch();
  initCategoryLinks();
  initCart();
  initProductModal();
  initCheckout();
  initHero();
  loadProducts();
  updateCartBadge();
});

// --- Navbar Scroll Effect ---
function initNavbar() {
  const navbar = $('#navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });
}

// --- Hero Section ---
function initHero() {
  const cta = $('#hero-cta');
  if (cta) {
    cta.addEventListener('click', () => {
      $('#shop-section').scrollIntoView({ behavior: 'smooth' });
    });
  }
}

// --- Search ---
function initSearch() {
  const toggle = $('#search-toggle');
  const wrapper = $('#search-wrapper');
  const input = $('#search-input');
  let debounceTimer;

  toggle.addEventListener('click', () => {
    wrapper.classList.toggle('active');
    if (wrapper.classList.contains('active')) {
      input.focus();
    } else {
      input.value = '';
      currentSearch = '';
      loadProducts();
    }
  });

  input.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentSearch = e.target.value.trim();
      loadProducts();
    }, 300);
  });
}

// --- Category Navigation ---
function initCategoryLinks() {
  const links = $$('.nav-link[data-category]');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      currentCategory = link.dataset.category;

      // Update shop title
      const title = currentCategory === 'All' ? 'All Collections' : currentCategory;
      $('#shop-title').textContent = title;

      loadProducts();
      $('#shop-section').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Sort select
  $('#sort-select').addEventListener('change', (e) => {
    currentSort = e.target.value;
    loadProducts();
  });
}

// --- Load Products ---
async function loadProducts() {
  const grid = $('#product-grid');
  const spinner = $('#loading-spinner');

  // Show loading
  grid.style.opacity = '0.5';
  spinner.classList.add('visible');

  // Build query string
  const params = new URLSearchParams();
  if (currentCategory !== 'All') params.append('category', currentCategory);
  if (currentSearch) params.append('search', currentSearch);
  if (currentSort) params.append('sort', currentSort);

  const queryString = params.toString();
  const data = await api(`/products${queryString ? '?' + queryString : ''}`);

  spinner.classList.remove('visible');
  grid.style.opacity = '1';

  if (data.success) {
    renderProducts(data.products);
    $('#shop-count').textContent = `${data.count} piece${data.count !== 1 ? 's' : ''}`;
  }
}

// --- Render Products ---
function renderProducts(products) {
  const grid = $('#product-grid');

  if (products.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 80px 20px; color: var(--color-text-muted);">
        <p style="font-family: var(--font-heading); font-size: 24px; margin-bottom: 8px; color: var(--color-text-secondary);">No items found</p>
        <p style="font-size: 14px;">Try a different category or search term</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map((product, i) => {
    const stars = renderStars(product.rating);
    const discount = product.originalPrice
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;
    const badgeClass = product.badge
      ? `badge-${product.badge.toLowerCase()}` : '';

    return `
      <article class="product-card" data-id="${product.id}" style="animation-delay: ${i * 0.06}s" tabindex="0" role="button" aria-label="View ${product.name}">
        <div class="product-card-image">
          <img src="${product.image}" alt="${product.name}" loading="lazy">
          ${product.badge ? `<span class="product-badge ${badgeClass}">${product.badge}</span>` : ''}
          <button class="product-quick-add" data-id="${product.id}" aria-label="Quick add ${product.name}">Quick Add</button>
        </div>
        <div class="product-card-info">
          <p class="product-card-category">${product.category}</p>
          <h3 class="product-card-name">${product.name}</h3>
          <div class="product-card-rating">
            <span class="stars">${stars}</span>
            <span class="rating-count">(${product.reviews})</span>
          </div>
          <div class="product-card-price">
            <span class="current-price">$${product.price.toFixed(2)}</span>
            ${product.originalPrice ? `<span class="original-price">$${product.originalPrice.toFixed(2)}</span>` : ''}
            ${discount > 0 ? `<span class="discount-tag">-${discount}%</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Animate cards in
  grid.querySelectorAll('.product-card').forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    setTimeout(() => {
      card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, i * 60);
  });

  // Card click → open detail
  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', (e) => {
      // Don't open detail if clicking Quick Add
      if (e.target.classList.contains('product-quick-add')) return;
      const id = parseInt(card.dataset.id);
      openProductDetail(id);
    });
  });

  // Quick Add buttons
  grid.querySelectorAll('.product-quick-add').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      const data = await api('/products/' + id);
      if (data.success) {
        const p = data.product;
        await addToCart(p.id, 1, p.sizes[0], p.colors[0]);
      }
    });
  });
}

// --- Stars Renderer ---
function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// --- Product Detail Modal ---
function initProductModal() {
  const modal = $('#product-modal');
  const closeBtn = $('#modal-close');

  closeBtn.addEventListener('click', () => closeModal(modal));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal(modal);
  });

  // Quantity controls
  $('#qty-minus').addEventListener('click', () => {
    if (quantity > 1) {
      quantity--;
      $('#qty-value').textContent = quantity;
    }
  });

  $('#qty-plus').addEventListener('click', () => {
    if (quantity < 10) {
      quantity++;
      $('#qty-value').textContent = quantity;
    }
  });

  // Add to Cart button
  $('#add-to-cart-btn').addEventListener('click', async () => {
    if (!selectedProduct) return;
    await addToCart(selectedProduct.id, quantity, selectedSize, selectedColor);
    closeModal(modal);
  });
}

async function openProductDetail(productId) {
  const data = await api(`/products/${productId}`);
  if (!data.success) return;

  const product = data.product;
  selectedProduct = product;
  quantity = 1;
  selectedSize = product.sizes[0];
  selectedColor = product.colors[0];

  // Fill modal
  $('#detail-image').src = product.image;
  $('#detail-image').alt = product.name;
  $('#detail-category').textContent = product.category;
  $('#detail-name').textContent = product.name;
  $('#detail-price').textContent = `$${product.price.toFixed(2)}`;
  $('#detail-description').textContent = product.description;
  $('#qty-value').textContent = '1';

  // Badge
  const badge = $('#detail-badge');
  if (product.badge) {
    badge.textContent = product.badge;
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }

  // Original price
  const origPrice = $('#detail-original-price');
  if (product.originalPrice) {
    origPrice.textContent = `$${product.originalPrice.toFixed(2)}`;
    origPrice.style.display = 'inline';
  } else {
    origPrice.style.display = 'none';
  }

  // Rating
  $('#detail-rating').innerHTML = `
    <span class="stars">${renderStars(product.rating)}</span>
    <span>${product.rating} · ${product.reviews} reviews</span>
  `;

  // Sizes
  const sizesContainer = $('#detail-sizes');
  sizesContainer.innerHTML = product.sizes.map(size => `
    <button class="size-btn ${size === selectedSize ? 'selected' : ''}" data-size="${size}">${size}</button>
  `).join('');
  sizesContainer.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sizesContainer.querySelectorAll('.size-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSize = btn.dataset.size;
    });
  });

  // Colors
  const colorsContainer = $('#detail-colors');
  colorsContainer.innerHTML = product.colors.map(color => `
    <button class="color-btn ${color === selectedColor ? 'selected' : ''}" data-color="${color}">${color}</button>
  `).join('');
  colorsContainer.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      colorsContainer.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedColor = btn.dataset.color;
    });
  });

  openModal($('#product-modal'));
}

// --- Cart Sidebar ---
function initCart() {
  const cartBtn = $('#cart-btn');
  const overlay = $('#cart-overlay');
  const closeBtn = $('#cart-close');

  cartBtn.addEventListener('click', () => openCart());
  overlay.addEventListener('click', () => closeCart());
  closeBtn.addEventListener('click', () => closeCart());
}

function openCart() {
  loadCart();
  $('#cart-sidebar').classList.add('active');
  $('#cart-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  $('#cart-sidebar').classList.remove('active');
  $('#cart-overlay').classList.remove('active');
  document.body.style.overflow = '';
}

async function loadCart() {
  const data = await api('/cart');
  if (!data.success) return;

  renderCartItems(data.items, data.total, data.itemCount);
}

function renderCartItems(items, total, itemCount) {
  const container = $('#cart-items');
  const emptyEl = $('#cart-empty');
  const footerEl = $('#cart-footer');

  if (items.length === 0) {
    container.innerHTML = '';
    emptyEl.classList.add('visible');
    footerEl.classList.add('hidden');
    return;
  }

  emptyEl.classList.remove('visible');
  footerEl.classList.remove('hidden');

  container.innerHTML = items.map(item => `
    <div class="cart-item" data-id="${item.id}">
      <div class="cart-item-image">
        <img src="${item.product.image}" alt="${item.product.name}">
      </div>
      <div class="cart-item-details">
        <p class="cart-item-name">${item.product.name}</p>
        <p class="cart-item-variant">${item.size} · ${item.color}</p>
        <p class="cart-item-price">$${item.subtotal.toFixed(2)}</p>
        <div class="cart-item-actions">
          <button class="cart-qty-btn" data-action="decrease" data-id="${item.id}">−</button>
          <span class="cart-item-qty">${item.quantity}</span>
          <button class="cart-qty-btn" data-action="increase" data-id="${item.id}">+</button>
          <button class="cart-item-remove" data-id="${item.id}">Remove</button>
        </div>
      </div>
    </div>
  `).join('');

  $('#cart-total').textContent = `$${total.toFixed(2)}`;

  // Quantity buttons
  container.querySelectorAll('.cart-qty-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const item = items.find(i => i.id === id);
      if (!item) return;

      const newQty = btn.dataset.action === 'increase'
        ? item.quantity + 1
        : item.quantity - 1;

      await api(`/cart/${id}`, {
        method: 'PUT',
        body: { quantity: newQty }
      });
      loadCart();
      updateCartBadge();
    });
  });

  // Remove buttons
  container.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', async () => {
      await api(`/cart/${btn.dataset.id}`, { method: 'DELETE' });
      loadCart();
      updateCartBadge();
    });
  });
}

async function addToCart(productId, qty, size, color) {
  const data = await api('/cart', {
    method: 'POST',
    body: { productId, quantity: qty, size, color }
  });

  if (data.success) {
    showToast('Added to bag!');
    updateCartBadge();
  }
}

async function updateCartBadge() {
  const data = await api('/cart');
  if (data.success) {
    const badge = $('#cart-badge');
    badge.textContent = data.itemCount;
    badge.classList.toggle('visible', data.itemCount > 0);
  }
}

// --- Checkout ---
function initCheckout() {
  const checkoutBtn = $('#checkout-btn');
  const checkoutClose = $('#checkout-close');
  const checkoutModal = $('#checkout-modal');
  const form = $('#checkout-form');
  const confirmationModal = $('#confirmation-modal');
  const continueShopping = $('#continue-shopping-btn');

  checkoutBtn.addEventListener('click', () => {
    closeCart();
    openCheckout();
  });

  checkoutClose.addEventListener('click', () => closeModal(checkoutModal));
  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal) closeModal(checkoutModal);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await placeOrder();
  });

  continueShopping.addEventListener('click', () => {
    closeModal(confirmationModal);
    loadProducts();
  });

  confirmationModal.addEventListener('click', (e) => {
    if (e.target === confirmationModal) {
      closeModal(confirmationModal);
      loadProducts();
    }
  });
}

async function openCheckout() {
  const data = await api('/cart');
  if (!data.success || data.items.length === 0) return;

  // Render checkout items
  const container = $('#checkout-items');
  container.innerHTML = data.items.map(item => `
    <div class="checkout-item">
      <div class="checkout-item-image">
        <img src="${item.product.image}" alt="${item.product.name}">
      </div>
      <div class="checkout-item-info">
        <p class="checkout-item-name">${item.product.name}</p>
        <p class="checkout-item-variant">${item.size} · ${item.color} · Qty: ${item.quantity}</p>
      </div>
      <p class="checkout-item-price">$${item.subtotal.toFixed(2)}</p>
    </div>
  `).join('');

  // Update totals
  $('#checkout-subtotal').textContent = `$${data.total.toFixed(2)}`;
  $('#checkout-total').textContent = `$${data.total.toFixed(2)}`;
  $('#order-total-display').textContent = `$${data.total.toFixed(2)}`;

  openModal($('#checkout-modal'));
}

async function placeOrder() {
  const cartData = await api('/cart');
  if (!cartData.success || cartData.items.length === 0) return;

  const customer = {
    name: $('#customer-name').value.trim(),
    email: $('#customer-email').value.trim(),
    phone: $('#customer-phone').value.trim(),
    address: $('#customer-address').value.trim()
  };

  const items = cartData.items.map(item => ({
    productId: item.productId,
    quantity: item.quantity,
    size: item.size,
    color: item.color
  }));

  const btn = $('#place-order-btn');
  btn.textContent = 'Processing...';
  btn.disabled = true;

  const data = await api('/orders', {
    method: 'POST',
    body: { customer, items }
  });

  btn.disabled = false;

  if (data.success) {
    closeModal($('#checkout-modal'));

    // Format WhatsApp message
    const whatsappNumber = '918409849487'; // Provided by user
    
    // Replace traditional spaces with URL encoded spaces (%20) and newlines (%0A)
    const orderDetails = cartData.items.map(item => 
      `▪️ *${item.quantity}x ${item.product.name}*%0A   (Variant: ${item.size}, ${item.color}) - $${item.subtotal.toFixed(2)}`
    ).join('%0A%0A');
    
    let message = `*New Order - Chsoni Store*%0A%0A`;
    message += `*Items Ordered:*%0A${orderDetails}%0A%0A`;
    message += `*Total Amount:* $${cartData.total.toFixed(2)}%0A%0A`;
    message += `*Customer Details:*%0A👤 Name: ${customer.name}%0A📧 Email: ${customer.email}%0A📞 Phone: ${customer.phone || 'N/A'}%0A📍 Address: ${customer.address}%0A%0A_Please confirm my order._`;

    // 1. Show confirmation modal on website
    $('#confirmation-order-id').textContent = `Order Sent via WhatsApp!`;
    $('#confirmation-details').innerHTML = `
      <p><span>Total</span> <strong>$${cartData.total.toFixed(2)}</strong></p>
      <p style="margin-top: 10px; font-weight: 500; font-size: 14px; color: #128c7e;">We are completing your order on WhatsApp. Please hit send!</p>
    `;
    openModal($('#confirmation-modal'));

    // 2. Clear cart UI
    $('#checkout-form').reset();
    btn.innerHTML = 'Place Order — <span id="order-total-display">$0.00</span>';
    updateCartBadge();

    // 3. Open WhatsApp in new tab
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
  } else {
    showToast(data.message || 'Order failed. Please try again.');
    btn.innerHTML = `Place Order — <span id="order-total-display">$${cartData.total.toFixed(2)}</span>`;
  }
}

// --- Modal Helpers ---
function openModal(modal) {
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

// --- Toast ---
function showToast(message) {
  const toast = $('#toast');
  const msg = $('#toast-msg');
  msg.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2500);
}

// --- Keyboard Support ---
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    // Close any open modal
    $$('.modal-overlay.active').forEach(m => closeModal(m));
    closeCart();
  }
});
