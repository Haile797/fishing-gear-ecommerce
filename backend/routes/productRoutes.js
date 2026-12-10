const express = require('express');
const router = express.Router();
const db = require('../config/db');
const productController = require('../controllers/productController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Giữ tương thích ngược nếu Frontend cũ gọi /api/products/categories
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await db.query('SELECT * FROM categories ORDER BY category_name ASC');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message, error: error.message });
  }
});

// Public Product Routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Admin Protected CRUD Routes
router.post('/', verifyToken, isAdmin, productController.createProduct);
router.put('/:id', verifyToken, isAdmin, productController.updateProduct);
router.delete('/:id', verifyToken, isAdmin, productController.deleteProduct);

module.exports = router;