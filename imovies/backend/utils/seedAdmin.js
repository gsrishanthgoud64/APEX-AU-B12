const { connectDB } = require('../config/db');
const env = require('../config/env');
const User = require('../models/User');

async function seedAdmin() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Cannot seed admin without a valid MONGO_URI.');
    process.exit(1);
  }

  const existing = await User.findOne({ email: env.adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Updated existing user ${env.adminEmail} to admin role.`);
    } else {
      console.log(`Admin user ${env.adminEmail} already exists.`);
    }
    process.exit(0);
  }

  await User.create({
    name: 'IMOVIES Administrator',
    email: env.adminEmail,
    password: env.adminPassword,
    role: 'admin',
    city: 'Hyderabad',
  });

  console.log(`Created admin user: ${env.adminEmail}`);
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
