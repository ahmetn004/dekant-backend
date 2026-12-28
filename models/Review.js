const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, required: true, trim: true, maxlength: 1000 }
}, { timestamps: true, strict: 'throw' });

reviewSchema.index({ user: 1, product: 1 }, { unique: true });

async function recalculate(productId) {
  const result = await mongoose.model('Review').aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: '$product', average: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  await mongoose.model('Product').updateOne(
    { _id: productId },
    { $set: { ratingAverage: result[0]?.average || 0, ratingCount: result[0]?.count || 0 } }
  );
}

// Odgovor čeka novi prosjek, da prodavnica odmah povuče tačnu ocjenu
reviewSchema.post('save', function () { return recalculate(this.product).catch(console.error); });
reviewSchema.post('findOneAndDelete', function (doc) {
  return doc ? recalculate(doc.product).catch(console.error) : undefined;
});

module.exports = mongoose.model('Review', reviewSchema);
