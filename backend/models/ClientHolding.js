import mongoose from 'mongoose';

const clientHoldingSchema = new mongoose.Schema({
  client_id:     { type: String, required: true },
  fund_id:       { type: String, required: true },
  fund_name:     { type: String, required: true },
  current_value: { type: Number, required: true },
}, { timestamps: true });

clientHoldingSchema.index({ client_id: 1 });

export default mongoose.model('ClientHolding', clientHoldingSchema);