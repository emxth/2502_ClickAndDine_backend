const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');
const { auth, adminAuth } = require('./middleware/auth');
const { errorHandler } = require('./middleware/error');

const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

require('dotenv').config();

// Initialize the app
const app = express();

// Assign port
const PORT = process.env.PORT || 8081;

app.use(cors());
app.use(bodyParser.json());

// Database link
const URL = process.env.MONGODB_URL;

// MongoDB configuration
mongoose.connect(URL).then(() => {
  console.log('Connected to MongoDB');
})
.catch((error) => {
  console.error('Error connecting to MongoDB:', error);
});

// Connect to the database
mongoose.connection.once('open', () => {
  console.log('MongoDB connection established successfully');
})

// Import routes
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Load to the existing port
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
})