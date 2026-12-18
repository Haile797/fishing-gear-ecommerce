const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// 1. Lấy toàn bộ đánh giá công khai (cho trang /reviews)
router.get('/', async (req, res) => {
    try {
        const [reviews] = await db.query(
            `SELECT 
                r.review_id,
                r.product_id,
                r.user_id,
                r.rating,
                r.comment,
                r.created_at,
                u.full_name,
                p.product_name,
                p.image_url,
                p.price
             FROM reviews r
             LEFT JOIN users u ON r.user_id = u.user_id
             LEFT JOIN products p ON r.product_id = p.product_id
             ORDER BY r.review_id DESC`
        );
        res.json(reviews);
    } catch (error) {
        console.error('Get All Reviews Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 2. Lấy toàn bộ đánh giá cho Admin (kèm email khách hàng để quản lý)
router.get('/admin/all', verifyToken, isAdmin, async (req, res) => {
    try {
        const [reviews] = await db.query(
            `SELECT 
                r.review_id,
                r.product_id,
                r.user_id,
                r.rating,
                r.comment,
                r.created_at,
                u.full_name,
                u.email,
                p.product_name,
                p.image_url,
                p.price
             FROM reviews r
             LEFT JOIN users u ON r.user_id = u.user_id
             LEFT JOIN products p ON r.product_id = p.product_id
             ORDER BY r.review_id DESC`
        );
        res.json(reviews);
    } catch (error) {
        console.error('Admin Get All Reviews Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 3. Khách hàng gửi đánh giá mới
router.post('/', verifyToken, async (req, res) => {
    try {
        const { product_id, rating, comment } = req.body;
        const userId = req.user.user_id || req.user.id;

        if (!product_id) {
            return res.status(400).json({ message: 'Product ID is required.' });
        }
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5 stars.' });
        }

        await db.query(
            'INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)',
            [userId, product_id, rating, (comment || '').trim()]
        );

        res.status(201).json({ message: 'Review submitted successfully.' });
    } catch (error) {
        console.error('Submit Review Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// 4. Admin xóa đánh giá spam / không phù hợp
router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM reviews WHERE review_id = ?',
            [req.params.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Review not found.' });
        }
        res.json({ message: 'Review deleted successfully.' });
    } catch (error) {
        console.error('Delete Review Error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;