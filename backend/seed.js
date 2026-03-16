import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Client from './models/Client.js';
import ModelFund from './models/ModelFund.js';
import ClientHolding from './models/ClientHolding.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/mutualfund';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB:', mongoose.connection.host);

  await Client.deleteMany({});
  await ModelFund.deleteMany({});
  await ClientHolding.deleteMany({});
  console.log('🗑  Cleared existing data');

  await Client.insertMany([
    { client_id: 'C001', client_name: 'Amit Sharma',  total_invested: 500000 },
    { client_id: 'C002', client_name: 'Priya Nair',   total_invested: 300000 },
    { client_id: 'C003', client_name: 'Rohan Mehta',  total_invested: 750000 },
  ]);
  console.log('👤 Seeded clients');

  await ModelFund.insertMany([
    { fund_id: 'F001', fund_name: 'Mirae Asset Large Cap Fund',         asset_class: 'EQUITY', allocation_pct: 30 },
    { fund_id: 'F002', fund_name: 'Parag Parikh Flexi Cap Fund',        asset_class: 'EQUITY', allocation_pct: 25 },
    { fund_id: 'F003', fund_name: 'HDFC Mid Cap Opportunities Fund',    asset_class: 'EQUITY', allocation_pct: 20 },
    { fund_id: 'F004', fund_name: 'ICICI Prudential Bond Fund',         asset_class: 'DEBT',   allocation_pct: 15 },
    { fund_id: 'F005', fund_name: 'Nippon India Gold ETF',              asset_class: 'GOLD',   allocation_pct: 10 },
  ]);
  console.log('📊 Seeded model funds');

  await ClientHolding.insertMany([
    { client_id: 'C001', fund_id: 'F001', fund_name: 'Mirae Asset Large Cap Fund',       current_value: 90000  },
    { client_id: 'C001', fund_id: 'F002', fund_name: 'Parag Parikh Flexi Cap Fund',      current_value: 155000 },
    { client_id: 'C001', fund_id: 'F003', fund_name: 'HDFC Mid Cap Opportunities Fund',  current_value: 0      },
    { client_id: 'C001', fund_id: 'F004', fund_name: 'ICICI Prudential Bond Fund',       current_value: 110000 },
    { client_id: 'C001', fund_id: 'F005', fund_name: 'Nippon India Gold ETF',            current_value: 145000 },
    { client_id: 'C001', fund_id: 'F006', fund_name: 'Axis Bluechip Fund',               current_value: 80000  },
    { client_id: 'C002', fund_id: 'F001', fund_name: 'Mirae Asset Large Cap Fund',       current_value: 100000 },
    { client_id: 'C002', fund_id: 'F002', fund_name: 'Parag Parikh Flexi Cap Fund',      current_value: 80000  },
    { client_id: 'C002', fund_id: 'F004', fund_name: 'ICICI Prudential Bond Fund',       current_value: 70000  },
    { client_id: 'C002', fund_id: 'F005', fund_name: 'Nippon India Gold ETF',            current_value: 50000  },
    { client_id: 'C003', fund_id: 'F001', fund_name: 'Mirae Asset Large Cap Fund',       current_value: 250000 },
    { client_id: 'C003', fund_id: 'F002', fund_name: 'Parag Parikh Flexi Cap Fund',      current_value: 200000 },
    { client_id: 'C003', fund_id: 'F003', fund_name: 'HDFC Mid Cap Opportunities Fund',  current_value: 150000 },
    { client_id: 'C003', fund_id: 'F004', fund_name: 'ICICI Prudential Bond Fund',       current_value: 100000 },
    { client_id: 'C003', fund_id: 'F005', fund_name: 'Nippon India Gold ETF',            current_value: 50000  },
  ]);
  console.log('💼 Seeded client holdings');

  await mongoose.disconnect();
  console.log('✅ Seed complete!');
}

seed().catch(err => { console.error(err); process.exit(1); });