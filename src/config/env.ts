import crypto from 'crypto';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const envPath = path.join(__dirname, '../../.env');
dotenv.config({ path: envPath });

const isProduction = process.env.NODE_ENV === 'production';

// Creates a strong secret on the first run and saves it in .env
const secret = (name: string): string => {
  const current = process.env[name];

  if (current && current.length >= 32) return current;

  if (current) {
    throw new Error(`${name} must be at least 32 characters long.`);
  }

  if (isProduction) {
    throw new Error(`${name} is missing. Add it to your environment.`);
  }

  const value = crypto.randomBytes(48).toString('hex');
  const file = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const line = new RegExp(`^${name}=.*$`, 'm');

  fs.writeFileSync(
    envPath,
    line.test(file) ? file.replace(line, `${name}=${value}`) : `${file}\n${name}=${value}\n`
  );
  process.env[name] = value;
  console.log(`🔑 ${name} generated and saved to .env`);
  return value;
};

const mongoUri = (process.env.MONGO_URI || '').trim();

if (!mongoUri) {
  throw new Error('MONGO_URI is empty. Open the .env file and add your MongoDB connection string.');
}

export const env = {
  isProduction,
  mongoUri,
  port: Number(process.env.PORT) || 8000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim()),
  accessSecret: secret('JWT_ACCESS_SECRET'),
  refreshSecret: secret('JWT_REFRESH_SECRET'),
};
