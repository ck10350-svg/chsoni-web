// Agent 2: Cart API routes
const express = require('express');
const router = express.Router();
const products = require('../data/products');

// In-memory cart storage
let cart = [];

// GET /api/cart - Get cart contents
router.get('/', (req, res) => {
  const cartWithDetails = cart.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      ...item,
      product: product || null,
      subtotal: product ? product.price * item.quantity : 0
    };
  });

  const total = cartWithDetails.reduce((sum, item) => sum + item.subtotal, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  res.json({
    success: true,
    items: cartWithDetails,
    total: Math.round(total * 100) / 100,
    itemCount
  });
});

// POST /api/cart - Add item to cart
router.post('/', (req, res) => {
  const { productId, quantity = 1, size, color } = req.body;

  // Validate product exists
  const product = products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  // Check if item already in cart with same size and color
  const existingIndex = cart.findIndex(
    item => item.productId === productId && item.size === size && item.color === color
  );

  if (existingIndex >= 0) {
    cart[existingIndex].quantity += quantity;
  } else {
    cart.push({
      id: Date.now().toString(),
      productId,
      quantity,
      size: size || product.sizes[0],
      color: color || product.colors[0]
    });
  }

  res.status(201).json({
    success: true,
    message: 'Item added to cart',
    cart: getCartSummary()
  });
});

// PUT /api/cart/:id - Update cart item quantity
router.put('/:id', (req, res) => {
  const { quantity } = req.body;
  const itemIndex = cart.findIndex(item => item.id === req.params.id);

  if (itemIndex < 0) {
    return res.status(404).json({ success: false, message: 'Cart item not found' });
  }

  if (quantity <= 0) {
    cart.splice(itemIndex, 1);
    return res.json({ success: true, message: 'Item removed from cart', cart: getCartSummary() });
  }

  cart[itemIndex].quantity = quantity;
  res.json({ success: true, message: 'Cart updated', cart: getCartSummary() });
});

// DELETE /api/cart/:id - Remove item from cart
router.delete('/:id', (req, res) => {
  const itemIndex = cart.findIndex(item => item.id === req.params.id);

  if (itemIndex < 0) {
    return res.status(404).json({ success: false, message: 'Cart item not found' });
  }

  cart.splice(itemIndex, 1);
  res.json({ success: true, message: 'Item removed from cart', cart: getCartSummary() });
});

// DELETE /api/cart - Clear entire cart
router.delete('/', (req, res) => {
  cart = [];
  res.json({ success: true, message: 'Cart cleared', cart: getCartSummary() });
});

function getCartSummary() {
  const cartWithDetails = cart.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      ...item,
      product,
      subtotal: product ? product.price * item.quantity : 0
    };
  });
  const total = cartWithDetails.reduce((sum, item) => sum + item.subtotal, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  return { items: cartWithDetails, total: Math.round(total * 100) / 100, itemCount };
}

// Export cart reference for orders
router.clearCart = () => { cart = []; };
router.getCart = () => cart;

module.exports = router;
