const db = require('../config/db');
const Order = require('../models/Order');

const ALLOWED_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

class OrderService {
  static async getAllOrders() {
    return await Order.findAll();
  }

  static async getUserOrders(userId) {
    return await Order.findByUserId(userId);
  }

  static async getOrderDetail(orderId, requester) {
    const order = await Order.findById(orderId);
    if (!order) {
      const error = new Error('Order not found.');
      error.statusCode = 404;
      throw error;
    }

    if (requester.role !== 'admin' && Number(order.user_id) !== Number(requester.user_id)) {
      const error = new Error('Access denied to this order.');
      error.statusCode = 403;
      throw error;
    }

    return order;
  }

  static async placeOrder(userId, payload) {
    let items = payload.items;

    // Nếu payload không truyền danh sách items trực tiếp, tự lấy từ giỏ hàng hiện tại của user
    if (!Array.isArray(items) || items.length === 0) {
      const [cartRows] = await db.query(
        `SELECT ci.product_id, ci.quantity
         FROM cart_items ci
         INNER JOIN carts c ON ci.cart_id = c.cart_id
         WHERE c.user_id = ?`,
        [userId]
      );
      items = cartRows;
    }

    if (!items || items.length === 0) {
      const error = new Error('Cart is empty. Cannot place order.');
      error.statusCode = 400;
      throw error;
    }

    const orderCode = `FG-${Date.now().toString().slice(-6)}`;
    return await Order.createTransaction({
      user_id: userId,
      order_code: orderCode,
      shipping_name: payload.shipping_name,
      shipping_phone: payload.shipping_phone,
      shipping_address: payload.shipping_address,
      payment_method: payload.payment_method,
      notes: payload.notes,
      items
    });
  }

  static async updateOrderStatus(orderId, orderStatus) {
    if (!ALLOWED_STATUSES.includes(orderStatus)) {
      const error = new Error('Invalid order status.');
      error.statusCode = 400;
      throw error;
    }

    const affectedRows = await Order.updateStatus(orderId, orderStatus);
    if (affectedRows === 0) {
      const error = new Error('Order not found.');
      error.statusCode = 404;
      throw error;
    }
  }
}

module.exports = OrderService;