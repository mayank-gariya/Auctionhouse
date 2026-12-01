import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { text, usernameError, emailError, passwordError } from '../utils/validate.js';

const COOKIE = 'refreshToken';

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict' as const,
  path: '/api/auth',
};

// Compared against when the email is unknown, so both cases take the same time
const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

// Only a hash of the refresh token is stored in the database
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

const generateAccessToken = (userId: string) => {
  return jwt.sign({ userId }, env.accessSecret, { expiresIn: '15m' }); // Short-lived (15 mins)
};

const generateRefreshToken = (userId: string) => {
  return jwt.sign({ userId }, env.refreshSecret, { expiresIn: '7d' }); // Long-lived (7 days)
};

// 1. SIGN UP
export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const username = text(req.body?.username);
    const email = text(req.body?.email).toLowerCase();
    const password = text(req.body?.password);

    if (!username || !email || !password) {
      res.status(400).json({ error: 'All fields are required.' });
      return;
    }

    const problem = usernameError(username) || emailError(email) || passwordError(password);

    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      res.status(400).json({ error: 'Username or email already exists.' });
      return;
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      username,
      email,
      passwordHash,
    });

    res.status(201).json({
      message: 'User registered successfully!',
      userId: newUser._id,
      username: newUser.username
    });
    return;
  } catch (error) {
    // Two sign-ups at the same moment are caught by the unique index
    if ((error as { code?: number }).code === 11000) {
      res.status(400).json({ error: 'Username or email already exists.' });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error during signup.' });
    return;
  }
};

// 2. SIGN IN
export const signin = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = text(req.body?.email).toLowerCase();
    const password = text(req.body?.password);

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (emailError(email) || password.length > 200) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = await User.findOne({ email });
    const isMatch = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);

    if (!user || !isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const accessToken = generateAccessToken(user._id.toString());
    const refreshToken = generateRefreshToken(user._id.toString());

    // Save refresh token hash in database for session validation
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    // Set Refresh Token as an secure HTTP-only Cookie
    res.cookie(COOKIE, refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 Days
    });

    res.status(200).json({
      message: 'Signed in successfully',
      accessToken,
      user: { id: user._id, username: user.username, email: user.email }
    });
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during signin.' });
    return;
  }
};

// 3. REFRESH ACCESS TOKEN
export const refreshTokenHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const incomingRefreshToken = req.cookies?.[COOKIE];

    if (typeof incomingRefreshToken !== 'string') {
      res.status(401).json({ error: 'Unauthorized. No refresh token provided.' });
      return;
    }

    let userId: string;

    try {
      const decoded = jwt.verify(incomingRefreshToken, env.refreshSecret, { algorithms: ['HS256'] });
      userId = (decoded as { userId: string }).userId;
    } catch {
      res.status(403).json({ error: 'Forbidden. Expired or invalid refresh token.' });
      return;
    }

    const user = await User.findOne({ refreshToken: hashToken(incomingRefreshToken) });

    if (!user || user._id.toString() !== userId) {
      res.status(403).json({ error: 'Forbidden. Invalid refresh token session.' });
      return;
    }

    res.status(200).json({ accessToken: generateAccessToken(userId) });
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to refresh token.' });
    return;
  }
};

// 4. LOG OUT
export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.cookies?.[COOKIE];

    if (typeof token === 'string') {
      await User.updateOne({ refreshToken: hashToken(token) }, { $set: { refreshToken: null } });
    }

    res.clearCookie(COOKIE, cookieOptions);
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to log out.' });
  }
};
