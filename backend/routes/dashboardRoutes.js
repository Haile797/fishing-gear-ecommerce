const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.get('/stats', verifyToken, isAdmin, async (req, res) => {
    try {
        const [summary] = await db.query(`
            SELECT 
                COUNT(order_id) AS total_orders,
                COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue
            FROM orders
        `);

        const [statusStats] = await db.query(`
            SELECT order_status, COUNT(*) AS count FROM orders GROUP BY order_status
        `);

        const [categoryStats] = await db.query(`
            SELECT c.category_name, COALESCE(SUM(oi.subtotal), 0) AS revenue
            FROM categories c
            LEFT JOIN products p ON c.category_id = p.category_id
            LEFT JOIN order_items oi ON p.product_id = oi.product_id
            GROUP BY c.category_id, c.category_name
        `);

        res.json({
            summary: summary[0],
            statusStats,
            categoryStats
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;