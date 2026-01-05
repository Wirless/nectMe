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

export async function configRoutes(fastify) {
  // Apply auth to all routes
  fastify.addHook('onRequest', authenticate);

  // Get WireGuard config for network
  fastify.get('/:networkId', async (request, reply) => {
    const networkId = parseInt(request.params.networkId);
    const userId = request.user.userId;

    try {
      // Get peer config
      const peer = db.prepare('SELECT * FROM peers WHERE network_id = ? AND user_id = ?').get(networkId, userId);
      
      if (!peer) {
        return reply.code(404).send({ error: 'Not a member of this network' });
      }

      // Get server config
      const serverPublicKey = process.env.WG_SERVER_PUBLIC_KEY;
      const serverEndpoint = process.env.WG_SERVER_ENDPOINT || `${process.env.SERVER_IP || 'localhost'}:51820`;
      const serverIP = process.env.SERVER_IP || 'localhost';

      if (!serverPublicKey) {
        return reply.code(500).send({ error: 'Server configuration incomplete' });
      }

      // Return WireGuard config in structured format
      return {
        interface: {
          privateKey: peer.private_key,
          address: peer.virtual_ip,
          dns: '8.8.8.8',
        },
        peer: {
          publicKey: serverPublicKey,
          endpoint: serverEndpoint,
          allowedIPs: '10.10.0.0/24',
          persistentKeepalive: 25,
        },
      };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to generate config' });
    }
  });
}

