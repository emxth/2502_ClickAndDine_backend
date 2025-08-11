const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { auth } = require('../middleware/auth');
const { adminAuth } = require('../middleware/adminAuth');

// @route   POST /api/orders
// @desc    Create new order
// @access  Private
router.post(
  '/',
  auth, // middleware function
  check('items', 'Items are required').isArray({ min: 1 }),
  check('items.*.product', 'Product ID is required').not().isEmpty(),
  check('items.*.quantity', 'Quantity must be at least 1').isInt({ min: 1 }),
  check('deliveryAddress', 'Delivery address is required').not().isEmpty(),
  check('paymentMethod', 'Payment method is required').not().isEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { items, deliveryAddress, paymentMethod } = req.body;
      let totalAmount = 0;
      const orderItems = [];

      // Validate all products first
      for (const item of items) {
        const product = await Product.findById(item.product);
        if (!product) {
          return res.status(404).json({
            success: false,
            error: `Product ${item.product} not found`
          });
        }
        if (!product.available) {
          return res.status(400).json({
            success: false,
            error: `${product.name} is unavailable`
          });
        }
        totalAmount += product.price * item.quantity;
        orderItems.push({
          product: item.product,
          quantity: item.quantity,
          price: product.price,
        });
      }

      const newOrder = new Order({
        user: req.user.id,
        items: orderItems,
        totalAmount,
        deliveryAddress,
        paymentMethod,
        paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
      });

      const savedOrder = await newOrder.save();
      const populatedOrder = await Order.findById(savedOrder._id)
        .populate('items.product', 'name price image')
        .populate('user', 'name email');

      res.json({
        success: true,
        order: populatedOrder
      });

    } catch (err) {
      console.error(err.message);
      res.status(500).json({
        success: false,
        error: 'Server Error'
      });
    }
  }
);

// @route   GET /api/orders
// @desc    Get all orders (admin) or user's orders
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'admin') {
      orders = await Order.find().populate('user', 'name email');
    } else {
      orders = await Order.find({ user: req.user.id });
    }

    res.json(orders);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      'items.product',
      'name price'
    );

    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    // Check if user owns the order or is admin
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    res.json(order);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Order not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (admin only)
// @access  Private (Admin)
router.put('/:id/status', adminAuth, async (req, res) => {
  try {
    const { orderStatus } = req.body;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { new: true }
    ).populate('user', 'name email');

    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    res.json(order);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Order not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;