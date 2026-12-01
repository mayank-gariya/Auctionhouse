import { env } from './config/env.js';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import auctionRoutes from './routes/auction.routes.js';
import { configureSockets } from './sockets/auction.socket.js';
import { connectToDb } from './config/db.js';
import { securityHeaders, rateLimit } from './middleware/security.middleware.js';

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.clientOrigins, methods: ["GET", "POST"] },
  maxHttpBufferSize: 10_000
});

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.set('io', io);
app.use(securityHeaders);
app.use(cors({ origin: env.clientOrigins, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api', rateLimit(300, 60 * 1000), auctionRoutes);
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found.' });
});

// Serves the built React app after "npm run build"
const clientDir = path.join(__dirname, '../frontend/dist');
app.use(express.static(clientDir));
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(clientDir, 'index.html'), (error) => error && next());
});

// Never sends stack traces to the browser
app.use((error: { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  const status = error.status && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Internal server error.' : 'Invalid request.' });
});

configureSockets(io);

connectToDb().then(() => {
  server.listen(env.port, () => {
    console.log(`🚀 Server is running on port ${env.port}`);
  });
});
