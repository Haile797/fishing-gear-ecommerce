const OrderService = require('../services/orderService');

const getAllOrders = async (req, res) => {
  try {
    const orders = await OrderService.getAllOrders();
    res.json(orders);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await OrderService.getUserOrders(req.user.user_id);
    res.json(orders);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await OrderService.getOrderDetail(req.params.id, req.user);
    res.json(order);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

const createOrder = async (req, res) => {
  try {
    const result = await OrderService.placeOrder(req.user.user_id, req.body);
    res.status(201).json({ ...result, message: 'Order placed successfully.' });
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message, error: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    await OrderService.updateOrderStatus(req.params.id, req.body.order_status);
    res.json({ message: 'Order status updated successfully.' });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message, error: error.message });
  }
};

module.exports = {
  getAllOrders,
  getMyOrders,
  getOrderById,
  createOrder,
  updateOrderStatus
};