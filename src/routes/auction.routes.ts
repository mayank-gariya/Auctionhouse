import { Router } from "express";
import * as Auction from "../controllers/auction.controller.js";
import { signup, signin, refreshTokenHandler, logout } from '../controllers/auth.controller.js';
import { verifyAccessToken } from '../middleware/auth.middleware.js';
import { rateLimit } from '../middleware/security.middleware.js';

const router = Router();

const authLimit = rateLimit(20, 15 * 60 * 1000);

router.post('/auth/signup', authLimit, signup);
router.post('/auth/signin', authLimit, signin);
router.post('/auth/refresh', refreshTokenHandler);
router.post('/auth/logout', logout);

router.post('/rooms', verifyAccessToken, Auction.CreateRoom);

router.get('/rooms/:roomId', verifyAccessToken, Auction.getRoomDetails);
router.post('/rooms/join/:roomId', verifyAccessToken, Auction.joinRoom);
router.post('/rooms/:roomId/items', verifyAccessToken, Auction.addItemToRoom);
router.get('/rooms/:roomId/items', verifyAccessToken, Auction.getItemsAdded);

export default router;
