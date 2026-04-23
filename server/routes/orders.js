// Agent 2: Order API routes
const express = require('express');
const router = express.Router();
const products = require('../data/products');

// In-memory orders storage
const orders = [];
let orderCounter = 1000;

// Receive cart reference from server setup
let cartModule = null;
router.setCartModule = (cm) => { cartModule = cm; };

// POST /api/orders - Place an order
router.post('/', (req, res) => {
  const { customer, items } = req.body;

  // Validate customer info
  if (!customer || !customer.name || !customer.email || !customer.address) {
    return res.status(400).json({
      success: false,
      message: 'Customer name, email, and address are required'
    });
  }

  // Validate items
  if (!items || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Order must contain at least one item'
    });
  }

  // Build order items with product details
  const orderItems = items.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      productId: item.productId,
      name: product ? product.name : 'Unknown Product',
      price: product ? product.price : 0,
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      subtotal: product ? product.price * item.quantity : 0
    };
  });

  const total = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

  orderCounter++;
  const order = {
    id: `ORD-${orderCounter}`,
    items: orderItems,
    total: Math.round(total * 100) / 100,
    customer: {
      name: customer.name,
      email: customer.email,
      address: customer.address,
      phone: customer.phone || ''
    },
    status: 'confirmed',
    createdAt: new Date().toISOString()
  };

  orders.push(order);

  // Clear the cart after successful order
  if (cartModule) {
    cartModule.clearCart();
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    order
  });
});

// GET /api/orders/:id - Get order details
router.get('/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }
  res.json({ success: true, order });
});

module.exports = router;
