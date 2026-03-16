import mongoose from 'mongoose';

const rebalanceItemSchema = new mongoose.Schema({
  session_id:        { type: mongoose.Schema.Types.ObjectId, ref: 'RebalanceSession', required: true },
  fund_id:           { type: String, required: true },
  fund_name:         { type: String, required: true },
  action:            { type: String, enum: ['BUY', 'SELL', 'HOLD', 'REVIEW'], required: true },
  amount:            { type: Number, default: 0 },
  current_pct:       { type: Number },
  target_pct:        { type: Number },
  post_rebalance_pct:{ type: Number },
  is_model_fund:     { type: Boolean, default: true },
});

rebalanceItemSchema.index({ session_id: 1 });

export default mongoose.model('RebalanceItem', rebalanceItemSchema);