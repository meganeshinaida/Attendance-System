import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/yibs_attendance',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-yibs-attendance',
  allowedIpRange: process.env.ALLOWED_IP_RANGE || '0.0.0.0/0',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
