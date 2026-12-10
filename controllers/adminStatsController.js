const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const catchAsync = require('../utils/catchAsync');

exports.stats = catchAsync(async (req, res) => {
  const statuses = ['na cekanju', 'potvrdjeno', 'poslato', 'isporuceno', 'otkazano'];
  const [
    totalOrders,
    revenueRows,
    statusRows,
    numberOfUsers,
    numberOfProducts,
    latestOrders,
    lowStockProducts
  ] = await Promise.all([
    Order.countDocuments(),
    Order.aggregate([
      { $match: { status: { $ne: 'otkazano' } } },
      { $group: { _id: null, revenue: { $sum: '$totalPrice' } } }
    ]),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    User.countDocuments(),
    Product.countDocuments(),
    Order.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(5),
    Product.aggregate([
      { $match: { isActive: true } },
      { $project: {
        name: 1,
        slug: 1,
        totalStock: {
          $reduce: {
            input: '$variants',
            initialValue: 0,
            in: { $add: ['$$value', '$$this.stock'] }
          }
        }
      }},
      { $match: { totalStock: { $lt: 10 } } },
      { $sort: { totalStock: 1, name: 1 } }
    ])
  ]);

  const statusCounts = Object.fromEntries(statuses.map((status) => [status, 0]));
  for (const row of statusRows) statusCounts[row._id] = row.count;

  res.json({
    success: true,
    data: {
      totalOrders,
      revenue: revenueRows[0]?.revenue || 0,
      ordersByStatus: statusCounts,
      numberOfUsers,
      numberOfProducts,
      latestOrders,
      lowStockProducts
    }
  });
});
