const db = require('../config/db');

class Category {
  static async findAll() {
    const [rows] = await db.query('SELECT * FROM categories ORDER BY category_name ASC');
    return rows;
  }

  static async findById(categoryId) {
    const [rows] = await db.query('SELECT * FROM categories WHERE category_id = ?', [categoryId]);
    return rows[0] || null;
  }

  static async countProducts(categoryId) {
    const [rows] = await db.query(
      "SELECT COUNT(*) AS total FROM products WHERE category_id = ? AND status != 'inactive'",
      [categoryId]
    );
    return rows[0].total;
  }

  static async create({ category_name, description, slug }) {
    const [result] = await db.query(
      'INSERT INTO categories (category_name, description, slug) VALUES (?, ?, ?)',
      [category_name, description || null, slug]
    );
    return result.insertId;
  }

  static async update(categoryId, { category_name, description }) {
    const [result] = await db.query(
      'UPDATE categories SET category_name = ?, description = ? WHERE category_id = ?',
      [category_name, description || null, categoryId]
    );
    return result.affectedRows;
  }

  static async delete(categoryId) {
    const [result] = await db.query('DELETE FROM categories WHERE category_id = ?', [categoryId]);
    return result.affectedRows;
  }
}

module.exports = Category;