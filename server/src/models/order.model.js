import mongoose from 'mongoose';

export const ORDER_STATUS = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  READY: 'READY',
  SERVED: 'SERVED',
};

export const ORDER_CHANNEL = {
  KITCHEN: 'KITCHEN',
  BAR: 'BAR',
};

const orderSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    tableNumber: { type: String, required: true },
    guestName: String,
    dish: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
    },
    itemName: { type: String, required: true },
    unitPrice: { type: Number },
    quantity: { type: Number, default: 1 },
    totalPrice: { type: Number },
    channel: {
      type: String,
      enum: Object.values(ORDER_CHANNEL),
      required: true,
    },
    notes: String,
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }, // waiter
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }, // kitchen / barista
    orderedAt: { type: Date, default: Date.now },
    startedAt: Date,
    readyAt: Date,
    servedAt: Date,
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);


