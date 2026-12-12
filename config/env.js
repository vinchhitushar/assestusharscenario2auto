require('dotenv').config();

const env = {
  baseUrl: process.env.BASE_URL || 'https://opensource-demo.orangehrmlive.com',
  admin: {
    username: process.env.ADMIN_USERNAME || 'Admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  },
};

module.exports = { env };
