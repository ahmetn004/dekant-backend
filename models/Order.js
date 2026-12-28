const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true, maxlength: 150 },
  label: { type: String, required: true, maxlength: 50 },
  type: { type: String, enum: ['dekant', 'original'], required: true },
  volumeMl: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
  setId: { type: String, maxlength: 10, default: '' },
  quantity: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger }
}, { _id: false, strict: 'throw' });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: { type: [itemSchema], required: true, validate: (v) => v.length >= 1 && v.length <= 70 },
  shippingAddress: {
    fullName: { type: String, required: true, maxlength: 100 },
    phone: { type: String, required: true, maxlength: 30 },
    street: { type: String, required: true, maxlength: 200 },
    city: { type: String, required: true, maxlength: 100 },
    postalCode: { type: String, required: true, maxlength: 20 },
    country: { type: String, required: true, maxlength: 100 }
  },
  // 'kartica' ostaje samo zbog starih narudžbi; nove ruta prima isključivo s pouzećem.
  paymentMethod: { type: String, enum: ['pouzecem', 'kartica'], required: true },
  itemsPrice: { type: Number, required: true, min: 0 },
  shippingPrice: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  status: {
    type: String, enum: ['na cekanju', 'potvrdjeno', 'poslato', 'isporuceno', 'otkazano'],
    default: 'na cekanju'
  },
  isPaid: { type: Boolean, default: false },
  note: { type: String, maxlength: 1000, default: '' }
}, { timestamps: true, strict: 'throw' });

module.exports = mongoose.model('Order', orderSchema);
