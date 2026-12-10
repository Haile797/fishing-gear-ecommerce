const Product = require('../models/Product');

class ProductService {
  static async getAllProducts(filters) {
    return await Product.findAll(filters);
  }

  static async getProductDetail(productId) {
    const product = await Product.findById(productId);
    if (!product) {
      const error = new Error('Product not found.');
      error.statusCode = 404;
      throw error;
    }

    const [related_products, reviews] = await Promise.all([
      Product.findRelatedByProductId(productId),
      Product.findReviewsByProductId(productId)
    ]);

    return { product, related_products, reviews };
  }

  static async createProduct(payload) {
    const { category_id, product_name, description, price, stock_quantity, image_url, related_ids } = payload;

    if (!category_id || !product_name || price === undefined) {
      const error = new Error('Category, product name, and price are required.');
      error.statusCode = 400;
      throw error;
    }

    const slug = `${product_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const status = Number(stock_quantity) > 0 ? 'active' : 'out_of_stock';

    const newProductId = await Product.createWithRelations(
      { category_id, product_name, slug, description, price, stock_quantity, image_url, status },
      related_ids
    );

    return newProductId;
  }

  static async updateProduct(productId, payload) {
    const { category_id, product_name, description, price, stock_quantity, image_url } = payload;
    const status = Number(stock_quantity) > 0 ? 'active' : 'out_of_stock';

    const affectedRows = await Product.update(productId, {
      category_id,
      product_name,
      description,
      price,
      stock_quantity,
      image_url,
      status
    });

    if (affectedRows === 0) {
      const error = new Error('Product not found.');
      error.statusCode = 404;
      throw error;
    }
  }

  static async deleteProduct(productId) {
    try {
      const affectedRows = await Product.hardDelete(productId);
      if (affectedRows === 0) {
        const error = new Error('Product not found.');
        error.statusCode = 404;
        throw error;
      }
      return { message: 'Product deleted permanently.' };
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
        await Product.softDelete(productId);
        return {
          message: 'Product removed from catalog (archived to preserve order history).'
        };
      }
      throw error;
    }
  }
}

module.exports = ProductService;