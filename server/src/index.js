import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import dotenv from 'dotenv';
import { authRoutes } from './routes/auth.js';
import { networkRoutes } from './routes/networks.js';
import { configRoutes } from './routes/config.js';
import { peerRoutes } from './routes/peers.js';
import { initDatabase } from './db/database.js';

dotenv.config();

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    },
  },
});

// Register plugins
await app.register(helmet, {
  contentSecurityPolicy: false, // Allow inline scripts for API docs
});

await app.register(cors, {
  origin: true, // Allow all origins in development
  credentials: true,
});

// Health check
app.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// API routes
await app.register(authRoutes, { prefix: '/api/auth' });
await app.register(networkRoutes, { prefix: '/api/networks' });
await app.register(configRoutes, { prefix: '/api/config' });
await app.register(peerRoutes, { prefix: '/api/peers' });

// Initialize database
await initDatabase();

// Start server
const start = async () => {
  try {
    await app.listen({ port: PORT, host: HOST });
    app.log.info(`🚀 NectMe Control Plane running on http://${HOST}:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();

