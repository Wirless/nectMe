import { exec } from 'child_process';
import { promisify } from 'util';
import { randomBytes } from 'crypto';
import { db } from '../db/database.js';

const execAsync = promisify(exec);
const WG_INTERFACE = process.env.WG_INTERFACE || 'wg0';
const VIRTUAL_SUBNET = process.env.VIRTUAL_SUBNET || '10.10.0.0/24';
const VIRTUAL_BASE_IP = process.env.VIRTUAL_BASE_IP || '10.10.0.1';

// Generate WireGuard key pair
function generateKeyPair() {
  return new Promise((resolve, reject) => {
    exec('wg genkey', (error, stdout) => {
      if (error) reject(error);
      const privateKey = stdout.trim();

      exec(`echo "${privateKey}" | wg pubkey`, (error, stdout) => {
        if (error) reject(error);
        const publicKey = stdout.trim();
        resolve({ privateKey, publicKey });
      });
    });
  });
}

// Get next available IP in subnet
function getNextAvailableIP() {
  const usedIPs = db
    .prepare('SELECT virtual_ip FROM peers WHERE virtual_ip IS NOT NULL')
    .all()
    .map((row) => {
      const match = row.virtual_ip.match(/10\.10\.0\.(\d+)/);
      return match ? parseInt(match[1]) : null;
    })
    .filter((ip) => ip !== null);

  // Start from .2 (1 is server)
  let nextIP = 2;
  while (usedIPs.includes(nextIP) && nextIP < 254) {
    nextIP++;
  }

  if (nextIP >= 254) {
    throw new Error('No available IPs in subnet');
  }

  return `10.10.0.${nextIP}/24`;
}

// Add peer to WireGuard
export async function addPeer(publicKey, allowedIP) {
  try {
    const cmd = `wg set ${WG_INTERFACE} peer ${publicKey} allowed-ips ${allowedIP}`;
    await execAsync(cmd);
    console.log(`✅ Added peer ${publicKey.substring(0, 16)}... with IP ${allowedIP}`);
  } catch (error) {
    console.error(`❌ Failed to add peer: ${error.message}`);
    throw error;
  }
}

// Remove peer from WireGuard
export async function removePeer(publicKey) {
  try {
    const cmd = `wg set ${WG_INTERFACE} peer ${publicKey} remove`;
    await execAsync(cmd);
    console.log(`✅ Removed peer ${publicKey.substring(0, 16)}...`);
  } catch (error) {
    // Ignore if peer doesn't exist
    if (!error.message.includes('not found')) {
      console.error(`❌ Failed to remove peer: ${error.message}`);
      throw error;
    }
  }
}

// Generate peer config and add to WireGuard
export async function generatePeerConfig(networkId, userId) {
  try {
    // Check if peer already exists
    const existingPeer = db.prepare('SELECT * FROM peers WHERE network_id = ? AND user_id = ?').get(networkId, userId);
    
    if (existingPeer) {
      // Re-add to WireGuard if not present
      try {
        await addPeer(existingPeer.public_key, existingPeer.virtual_ip);
      } catch (error) {
        // Peer might already exist, that's okay
      }
      return existingPeer;
    }

    // Generate keys
    const { privateKey, publicKey } = await generateKeyPair();

    // Get next available IP
    const virtualIP = getNextAvailableIP();

    // Add to database
    const result = db
      .prepare('INSERT INTO peers (network_id, user_id, public_key, private_key, virtual_ip) VALUES (?, ?, ?, ?, ?)')
      .run(networkId, userId, publicKey, privateKey, virtualIP);

    // Add to WireGuard
    await addPeer(publicKey, virtualIP);

    const peer = db.prepare('SELECT * FROM peers WHERE id = ?').get(result.lastInsertRowid);
    return peer;
  } catch (error) {
    console.error('Failed to generate peer config:', error);
    throw error;
  }
}

// Get WireGuard status
export async function getWireGuardStatus() {
  try {
    const { stdout } = await execAsync(`wg show ${WG_INTERFACE}`);
    return stdout;
  } catch (error) {
    return null;
  }
}

