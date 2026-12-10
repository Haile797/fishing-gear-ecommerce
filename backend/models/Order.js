const db = require('../config/db');

class Order {
  static async findAll() {
    const [rows] = await db.query(
      `SELECT o.*, u.full_name, u.email, p.payment_status
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.user_id
       LEFT JOIN payments p ON o.order_id = p.order_id
       ORDER BY o.created_at DESC`
    );
    return rows;
  }

  static async findByUserId(userId) {
    const [rows] = await db.query(
      `SELECT o.*, p.payment_status
       FROM orders o
       LEFT JOIN payments p ON o.order_id = p.order_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [userId]
    );
    return rows;
  }

  static async findById(orderId) {
    const [orders] = await db.query(
      `SELECT o.*, u.full_name, u.email, p.payment_status
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.user_id
       LEFT JOIN payments p ON o.order_id = p.order_id
       WHERE o.order_id = ?`,
      [orderId]
    );
    if (orders.length === 0) return null;

    const [items] = await db.query(
      `SELECT oi.*, COALESCE(pr.product_name, oi.product_name) AS product_name, pr.image_url
       FROM order_items oi
       LEFT JOIN products pr ON oi.product_id = pr.product_id
       WHERE oi.order_id = ?`,
      [orderId]
    );

    const [history] = await db.query(
      'SELECT *, new_status AS status FROM order_status_history WHERE order_id = ? ORDER BY changed_at ASC',
      [orderId]
    );

    return { ...orders[0], items, history };
  }

  static async createTransaction({
    user_id,
    order_code,
    shipping_name,
    shipping_phone,
    shipping_address,
    payment_method,
    notes,
    items
  }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      let totalAmount = 0;
      const validatedItems = [];

      for (const item of items) {
        const [prodRows] = await conn.query(
          'SELECT product_id, product_name, price, stock_quantity FROM products WHERE product_id = ? FOR UPDATE',
          [item.product_id]
        );
        if (prodRows.length === 0) {
          throw new Error(`Product ID ${item.product_id} not found.`);
        }
        const product = prodRows[0];
        if (product.stock_quantity < item.quantity) {
          throw new Error(`Insufficient stock for ${product.product_name}.`);
        }

        const unitPrice = Number(product.price);
        const itemSubtotal = unitPrice * Number(item.quantity);
        totalAmount += itemSubtotal;

        validatedItems.push({
          product_id: product.product_id,
          product_name: product.product_name,
          quantity: Number(item.quantity),
          unit_price: unitPrice,
          subtotal: itemSubtotal.toFixed(2),
          new_stock: product.stock_quantity - Number(item.quantity)
        });
      }

      const [orderResult] = await conn.query(
        `INSERT INTO orders (user_id, order_code, total_amount, order_status, shipping_name, shipping_phone, shipping_address, payment_method, notes)
         VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?)`,
        [
          user_id,
          order_code,
          totalAmount.toFixed(2),
          shipping_name,
          shipping_phone,
          shipping_address,
          payment_method || 'cod',
          notes || null
        ]
      );

      const orderId = orderResult.insertId;

      for (const vItem of validatedItems) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
          [orderId, vItem.product_id, vItem.product_name, vItem.quantity, vItem.unit_price, vItem.subtotal]
        );
        const nextStatus = vItem.new_stock > 0 ? 'active' : 'out_of_stock';
        await conn.query(
          'UPDATE products SET stock_quantity = ?, status = ? WHERE product_id = ?',
          [vItem.new_stock, nextStatus, vItem.product_id]
        );
      }

      const initialPaymentStatus = payment_method === 'bank_transfer' ? 'paid' : 'unpaid';
      await conn.query(
        'INSERT INTO payments (order_id, payment_method, payment_status, amount) VALUES (?, ?, ?, ?)',
        [orderId, payment_method || 'cod', initialPaymentStatus, totalAmount.toFixed(2)]
      );

      await conn.query(
        'INSERT INTO order_status_history (order_id, changed_by, old_status, new_status, note) VALUES (?, ?, ?, ?, ?)',
        [orderId, user_id, null, 'pending', 'Order placed by customer']
      );

      // Dọn giỏ hàng của user sau khi đặt đơn thành công
      await conn.query(
        'DELETE ci FROM cart_items ci INNER JOIN carts c ON ci.cart_id = c.cart_id WHERE c.user_id = ?',
        [user_id]
      );

      await conn.commit();
      return { order_id: orderId, order_code, total_amount: totalAmount };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async updateStatus(orderId, orderStatus) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        'SELECT order_status FROM orders WHERE order_id = ? FOR UPDATE',
        [orderId]
      );

      if (existing.length === 0) {
        await conn.rollback();
        return 0;
      }

      const oldStatus = existing[0].order_status;

      const [result] = await conn.query(
        'UPDATE orders SET order_status = ? WHERE order_id = ?',
        [orderStatus, orderId]
      );

      await conn.query(
        'INSERT INTO order_status_history (order_id, old_status, new_status, note) VALUES (?, ?, ?, ?)',
        [orderId, oldStatus, orderStatus, `Status updated to ${orderStatus} by administrator`]
      );

      if (orderStatus === 'delivered') {
        await conn.query(
          "UPDATE payments SET payment_status = 'paid' WHERE order_id = ?",
          [orderId]
        );
      }

      await conn.commit();
      return result.affectedRows;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}

module.exports = Order;