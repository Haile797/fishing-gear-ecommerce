const CategoryService = require('../services/categoryService');

const getAllCategories = async (req, res) => {
  try {
    const categories = await CategoryService.getAllCategories();
    res.json(categories);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const categoryId = await CategoryService.createCategory(req.body);
    res.status(201).json({ category_id: categoryId, message: 'Category created successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    await CategoryService.updateCategory(req.params.id, req.body);
    res.json({ message: 'Category updated successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    await CategoryService.deleteCategory(req.params.id);
    res.json({ message: 'Category deleted successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
};