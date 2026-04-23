// Agent 2: Main Express server
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');

// Connect cart module to orders for clearing after purchase
orderRoutes.setCartModule(cartRoutes);

app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n  ✨ Chsoni Women's Clothing Store`);
  console.log(`  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`  🌐 Server running at: http://localhost:${PORT}`);
  console.log(`  📦 API available at:  http://localhost:${PORT}/api`);
  console.log(`  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
});
