import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema({
  client_id:      { type: String, required: true, unique: true },
  client_name:    { type: String, required: true },
  total_invested: { type: Number, required: true },
}, { timestamps: true });

export default mongoose.model('Client', clientSchema);