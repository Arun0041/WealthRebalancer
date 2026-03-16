import mongoose from 'mongoose';

const rebalanceSessionSchema = new mongoose.Schema({
  client_id:       { type: String, required: true },
  portfolio_value: { type: Number, required: true },
  total_to_buy:    { type: Number, required: true },
  total_to_sell:   { type: Number, required: true },
  net_cash_needed: { type: Number, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'APPLIED', 'DISMISSED'],
    default: 'PENDING',
  },
}, { timestamps: true });

rebalanceSessionSchema.index({ client_id: 1, createdAt: -1 });

export default mongoose.model('RebalanceSession', rebalanceSessionSchema);