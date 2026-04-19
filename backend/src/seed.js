/**
 * Seed script — run once to populate tables, time slots, and an admin user.
 * Usage: node src/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Table = require('./models/Table');
const TimeSlot = require('./models/TimeSlot');
const User = require('./models/User');

const TABLES = [
  { name: 'T1', capacity: 2, location: 'indoor' },
  { name: 'T2', capacity: 2, location: 'indoor' },
  { name: 'T3', capacity: 4, location: 'indoor' },
  { name: 'T4', capacity: 4, location: 'indoor' },
  { name: 'T5', capacity: 6, location: 'indoor' },
  { name: 'T6', capacity: 6, location: 'outdoor' },
  { name: 'T7', capacity: 8, location: 'outdoor' },
  { name: 'B1', capacity: 2, location: 'bar' },
  { name: 'B2', capacity: 2, location: 'bar' },
];

// Lunch + dinner slots, Mon–Sun (0=Sun … 6=Sat)
const SLOT_TIMES = [
  '12:00', '12:30', '13:00', '13:30', '14:00',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00',
];

const USERS = [
  { email: 'admin@restaurant.com', password: 'admin1234', role: 'admin' },
  { email: 'staff@restaurant.com', password: 'staff1234', role: 'staff' },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Tables
  await Table.deleteMany({});
  const tables = await Table.insertMany(TABLES);
  console.log(`Seeded ${tables.length} tables`);

  // Time slots — all 7 days
  await TimeSlot.deleteMany({});
  const slots = [];
  for (let day = 0; day <= 6; day++) {
    for (const time of SLOT_TIMES) {
      slots.push({ dayOfWeek: day, time });
    }
  }
  await TimeSlot.insertMany(slots);
  console.log(`Seeded ${slots.length} time slots`);

  // Users
  for (const u of USERS) {
    const existing = await User.findOne({ email: u.email });
    if (!existing) {
      await User.create({ email: u.email, passwordHash: await bcrypt.hash(u.password, 10), role: u.role });
      console.log(`Created ${u.role}: ${u.email} / ${u.password}`);
    } else {
      console.log(`Already exists: ${u.email}`);
    }
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch(err => { console.error(err); process.exit(1); });
