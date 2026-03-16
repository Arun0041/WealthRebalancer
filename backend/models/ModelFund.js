import mongoose from 'mongoose';

const modelFundSchema = new mongoose.Schema({
  fund_id:        { type: String, required: true, unique: true },
  fund_name:      { type: String, required: true },
  asset_class:    { type: String, required: true, enum: ['EQUITY', 'DEBT', 'GOLD'] },
  allocation_pct: { type: Number, required: true }, // e.g. 30 => 30%
}, { timestamps: true });

export default mongoose.model('ModelFund', modelFundSchema);