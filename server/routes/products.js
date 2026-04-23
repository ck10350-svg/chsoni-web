// Agent 2: Product API routes
const express = require('express');
const router = express.Router();
const products = require('../data/products');

// GET /api/products - List all products with optional category and search filters
router.get('/', (req, res) => {
  let filtered = [...products];
  const { category, search, sort } = req.query;

  // Filter by category
  if (category && category !== 'All') {
    filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  // Search by name or description
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  // Sort
  if (sort === 'price-low') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-high') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sort === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (sort === 'newest') {
    filtered.sort((a, b) => b.id - a.id);
  }

  res.json({
    success: true,
    count: filtered.length,
    products: filtered
  });
});

// GET /api/products/categories - List all available categories
router.get('/categories', (req, res) => {
  const categories = ['All', ...new Set(products.map(p => p.category))];
  res.json({ success: true, categories });
});

// GET /api/products/:id - Get single product
router.get('/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  res.json({ success: true, product });
});

module.exports = router;
