const { Schema, model } = require('mongoose');

const reservationSchema = new Schema(
  {
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    guestName: { type: String, required: true },
    guestEmail: { type: String, required: true },
    guestPhone: { type: String },
    partySize: { type: Number, required: true },
    notes: { type: String },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'expired', 'seated', 'done'],
      default: 'pending',
    },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

reservationSchema.index({ tableId: 1, startTime: 1, endTime: 1 });
reservationSchema.index({ status: 1, expiresAt: 1 });
reservationSchema.index({ startTime: 1, status: 1 });
reservationSchema.index({ guestEmail: 1 });

module.exports = model('Reservation', reservationSchema);
