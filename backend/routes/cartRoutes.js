const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

// Lấy giỏ hàng của người dùng
router.get('/', verifyToken, async (req, res) => {
    try {
        const userId = req.user.user_id;
        let [carts] = await db.query('SELECT cart_id FROM carts WHERE user_id = ?', [userId]);
        if (carts.length === 0) {
            const [newCart] = await db.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
            return res.json({ cart_id: newCart.insertId, items: [] });
        }

        const cartId = carts[0].cart_id;
        const [items] = await db.query(
            `SELECT ci.cart_item_id, ci.quantity, p.product_id, p.product_name, p.price, p.image_url, p.stock_quantity
             FROM cart_items ci
             INNER JOIN products p ON ci.product_id = p.product_id
             WHERE ci.cart_id = ?`,
            [cartId]
        );

        res.json({ cart_id: cartId, items });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Thêm sản phẩm vào giỏ hàng
router.post('/add', verifyToken, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { product_id, quantity = 1 } = req.body;

        let [carts] = await db.query('SELECT cart_id FROM carts WHERE user_id = ?', [userId]);
        let cartId = carts.length > 0 ? carts[0].cart_id : (await db.query('INSERT INTO carts (user_id) VALUES (?)', [userId]))[0].insertId;

        await db.query(
            `INSERT INTO cart_items (cart_id, product_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
            [cartId, product_id, quantity, quantity]
        );

        res.json({ message: 'Item added to cart.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Cập nhật số lượng hoặc xóa mục trong giỏ
router.put('/item/:itemId', verifyToken, async (req, res) => {
    try {
        const { quantity } = req.body;
        if (quantity <= 0) {
            await db.query('DELETE FROM cart_items WHERE cart_item_id = ?', [req.params.itemId]);
        } else {
            await db.query('UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?', [quantity, req.params.itemId]);
        }
        res.json({ message: 'Cart updated.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;