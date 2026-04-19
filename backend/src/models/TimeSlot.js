const { Schema, model } = require('mongoose');

const timeSlotSchema = new Schema({
  dayOfWeek: { type: Number, min: 0, max: 6, required: true },
  time: { type: String, required: true }, // HH:MM
  isActive: { type: Boolean, default: true },
});

module.exports = model('TimeSlot', timeSlotSchema);
