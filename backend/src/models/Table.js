const { Schema, model } = require('mongoose');

const tableSchema = new Schema({
  name: { type: String, required: true },
  capacity: { type: Number, required: true },
  location: { type: String, enum: ['indoor', 'outdoor', 'bar'], default: 'indoor' },
  minDuration: { type: Number, default: 60 },
  maxDuration: { type: Number, default: 120 },
  isActive: { type: Boolean, default: true },
});

module.exports = model('Table', tableSchema);
