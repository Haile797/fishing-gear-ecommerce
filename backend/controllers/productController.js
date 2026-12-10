const ProductService = require('../services/productService');

const getAllProducts = async (req, res) => {
  try {
    const products = await ProductService.getAllProducts(req.query);
    res.json(products);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const data = await ProductService.getProductDetail(req.params.id);
    res.json(data);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const productId = await ProductService.createProduct(req.body);
    res.status(201).json({ product_id: productId, message: 'Product created successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    await ProductService.updateProduct(req.params.id, req.body);
    res.json({ message: 'Product updated successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const result = await ProductService.deleteProduct(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};