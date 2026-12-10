const db = require('../config/db');

class Product {
static async findAll({ category_id, search, sort }) {
    let query = `
      SELECT p.*, ANY_VALUE(c.category_name) AS category_name,
             COALESCE(AVG(r.rating), 0) AS avg_rating,
             COUNT(DISTINCT r.review_id) AS review_count
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN reviews r ON p.product_id = r.product_id
      WHERE COALESCE(p.status, 'active') != 'inactive'
    `;
    const params = [];

    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }

    if (search) {
      query += ' AND (p.product_name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' GROUP BY p.product_id, c.category_name';

    if (sort === 'price_asc') query += ' ORDER BY p.price ASC';
    else if (sort === 'price_desc') query += ' ORDER BY p.price DESC';
    else query += ' ORDER BY p.created_at DESC';

    const [rows] = await db.query(query, params);
    return rows;
  }

  static async findById(productId) {
    const [rows] = await db.query(
      `SELECT p.*, c.category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.category_id 
       WHERE p.product_id = ? AND p.status != 'inactive'`,
      [productId]
    );
    return rows[0] || null;
  }

  static async findRelatedByProductId(productId) {
    const [rows] = await db.query(
      `SELECT p.* FROM products p
       INNER JOIN product_related pr ON p.product_id = pr.related_product_id
       WHERE pr.product_id = ? AND p.status != 'inactive'`,
      [productId]
    );
    return rows;
  }

  static async findReviewsByProductId(productId) {
    const [rows] = await db.query(
      `SELECT r.*, u.full_name FROM reviews r
       INNER JOIN users u ON r.user_id = u.user_id
       WHERE r.product_id = ? ORDER BY r.created_at DESC`,
      [productId]
    );
    return rows;
  }

  static async createWithRelations(productData, relatedIds = []) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const { category_id, product_name, slug, description, price, stock_quantity, image_url, status } = productData;
      const [result] = await conn.query(
        `INSERT INTO products (category_id, product_name, slug, description, price, stock_quantity, image_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [category_id, product_name, slug, description, price, stock_quantity, image_url, status]
      );

      const newProductId = result.insertId;
      if (Array.isArray(relatedIds) && relatedIds.length > 0) {
        const values = relatedIds.map((relId) => [newProductId, relId]);
        await conn.query('INSERT INTO product_related (product_id, related_product_id) VALUES ?', [values]);
      }

      await conn.commit();
      return newProductId;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async update(productId, { category_id, product_name, description, price, stock_quantity, image_url, status }) {
    const [result] = await db.query(
      `UPDATE products 
       SET category_id = ?, product_name = ?, description = ?, price = ?, stock_quantity = ?, image_url = ?, status = ?
       WHERE product_id = ?`,
      [category_id, product_name, description, price, stock_quantity, image_url, status, productId]
    );
    return result.affectedRows;
  }

  static async hardDelete(productId) {
    await db.query('DELETE FROM cart_items WHERE product_id = ?', [productId]);
    await db.query('DELETE FROM product_related WHERE product_id = ? OR related_product_id = ?', [productId, productId]);
    const [result] = await db.query('DELETE FROM products WHERE product_id = ?', [productId]);
    return result.affectedRows;
  }

  static async softDelete(productId) {
    const [result] = await db.query(
      "UPDATE products SET status = 'inactive', stock_quantity = 0 WHERE product_id = ?",
      [productId]
    );
    return result.affectedRows;
  }
}

module.exports = Product;