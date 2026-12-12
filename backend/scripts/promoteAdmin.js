const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const { isValidEmail } = require('../utils/validators');

const promoteAdmin = async (email) => {
  if (!isValidEmail(email)) {
    throw new Error('Usage: npm run make-admin -- user@example.com');
  }

  try {
    await connectDB();
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      throw new Error(`No account found for ${email}. Sign up before promoting the account.`);
    }

    user.role = 'admin';
    await user.save();
    console.log(`${user.email} is now an admin.`);
  } finally {
    await mongoose.disconnect();
  }
};

promoteAdmin(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
