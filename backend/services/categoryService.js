const Category = require('../models/Category');

class CategoryService {
  static async getAllCategories() {
    return await Category.findAll();
  }

  static async createCategory({ category_name, description, slug }) {
    if (!category_name || !category_name.trim()) {
      const error = new Error('Category name is required.');
      error.statusCode = 400;
      throw error;
    }

    const generatedSlug =
      slug || category_name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');

    return await Category.create({
      category_name: category_name.trim(),
      description,
      slug: generatedSlug
    });
  }

  static async updateCategory(categoryId, { category_name, description }) {
    const affectedRows = await Category.update(categoryId, { category_name, description });
    if (affectedRows === 0) {
      const error = new Error('Category not found.');
      error.statusCode = 404;
      throw error;
    }
  }

  static async deleteCategory(categoryId) {
    const linkedProducts = await Category.countProducts(categoryId);
    if (linkedProducts > 0) {
      const error = new Error(
        `Cannot delete category because ${linkedProducts} product(s) are currently assigned to it.`
      );
      error.statusCode = 400;
      throw error;
    }

    try {
      const affectedRows = await Category.delete(categoryId);
      if (affectedRows === 0) {
        const error = new Error('Category not found.');
        error.statusCode = 404;
        throw error;
      }
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
        const fkError = new Error('Cannot delete category referenced by existing records.');
        fkError.statusCode = 400;
        throw fkError;
      }
      throw error;
    }
  }
}

module.exports = CategoryService;