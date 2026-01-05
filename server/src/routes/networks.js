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

export async function networkRoutes(fastify) {
  // Apply auth to all routes
  fastify.addHook('onRequest', authenticate);

  // List networks
  fastify.get('/', async (request, reply) => {
    try {
      const networks = db
        .prepare(
          `SELECT n.*, u.username as owner_name 
           FROM networks n 
           JOIN users u ON n.owner_id = u.id 
           ORDER BY n.created_at DESC`
        )
        .all();

      return networks;
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch networks' });
    }
  });

  // Create network
  fastify.post('/create', async (request, reply) => {
    const { name } = request.body;
    const userId = request.user.userId;

    if (!name || name.trim().length === 0) {
      return reply.code(400).send({ error: 'Network name is required' });
    }

    try {
      const result = db.prepare('INSERT INTO networks (name, owner_id) VALUES (?, ?)').run(name.trim(), userId);
      
      const network = db.prepare('SELECT * FROM networks WHERE id = ?').get(result.lastInsertRowid);
      
      return network;
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to create network' });
    }
  });

  // Join network
  fastify.post('/:id/join', async (request, reply) => {
    const networkId = parseInt(request.params.id);
    const userId = request.user.userId;

    try {
      // Check if network exists
      const network = db.prepare('SELECT * FROM networks WHERE id = ?').get(networkId);
      if (!network) {
        return reply.code(404).send({ error: 'Network not found' });
      }

      // Check if already joined
      const existingPeer = db.prepare('SELECT * FROM peers WHERE network_id = ? AND user_id = ?').get(networkId, userId);
      if (existingPeer) {
        return network; // Already joined, return network
      }

      // Generate WireGuard keys and assign IP (handled by WireGuard service)
      const { generatePeerConfig } = await import('../services/wireguard.js');
      const peerConfig = await generatePeerConfig(networkId, userId);

      return network;
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to join network' });
    }
  });

  // Leave network
  fastify.delete('/:id/leave', async (request, reply) => {
    const networkId = parseInt(request.params.id);
    const userId = request.user.userId;

    try {
      // Get peer info
      const peer = db.prepare('SELECT * FROM peers WHERE network_id = ? AND user_id = ?').get(networkId, userId);
      
      if (peer) {
        // Remove from WireGuard
        const { removePeer } = await import('../services/wireguard.js');
        await removePeer(peer.public_key);
        
        // Remove from database
        db.prepare('DELETE FROM peers WHERE id = ?').run(peer.id);
      }

      return { success: true };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to leave network' });
    }
  });

  // Get network peers
  fastify.get('/:id/peers', async (request, reply) => {
    const networkId = parseInt(request.params.id);

    try {
      const peers = db
        .prepare(
          `SELECT p.id, p.virtual_ip, p.public_key, p.last_seen, u.id as user_id, u.username
           FROM peers p
           JOIN users u ON p.user_id = u.id
           WHERE p.network_id = ?
           ORDER BY u.username`
        )
        .all(networkId);

      // Mark online if last_seen is within last 5 minutes
      const now = Date.now();
      const peersWithStatus = peers.map((peer) => ({
        ...peer,
        online: peer.last_seen ? now - new Date(peer.last_seen).getTime() < 5 * 60 * 1000 : false,
      }));

      return peersWithStatus;
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch peers' });
    }
  });
}

