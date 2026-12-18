const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Admin lấy toàn bộ đơn hàng & cập nhật trạng thái
router.get('/all', verifyToken, isAdmin, orderController.getAllOrders);
router.patch('/:id/status', verifyToken, isAdmin, orderController.updateOrderStatus);
router.put('/:id/status', verifyToken, isAdmin, orderController.updateOrderStatus);

// Customer đặt đơn & xem lịch sử đơn cá nhân
router.get('/', verifyToken, orderController.getMyOrders);
router.get('/my-orders', verifyToken, orderController.getMyOrders); // <-- Thêm dòng này TRƯỚC /:id
router.get('/:id', verifyToken, orderController.getOrderById);
router.post('/', verifyToken, orderController.createOrder);
router.post('/checkout', verifyToken, orderController.createOrder);
module.exports = router;