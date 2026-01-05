import { db } from '../db/database.js';

// Authentication middleware
async function authenticate(request, reply) {
  try {
    const jwt = await import('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
    const token = request.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return reply.code(401).send({ error: 'No token provided' });
    }

    const decoded = jwt.default.verify(token, JWT_SECRET);
    request.user = decoded;
  } catch (error) {
    return reply.code(401).send({ error: 'Invalid token' });
  }
}

export async function peerRoutes(fastify) {
  // Apply auth to all routes
  fastify.addHook('onRequest', authenticate);

  // Heartbeat (update last_seen)
  fastify.post('/:networkId/heartbeat', async (request, reply) => {
    const networkId = parseInt(request.params.networkId);
    const userId = request.user.userId;

    try {
      db.prepare('UPDATE peers SET last_seen = CURRENT_TIMESTAMP WHERE network_id = ? AND user_id = ?').run(
        networkId,
        userId
      );

      return { success: true };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to update heartbeat' });
    }
  });
}

