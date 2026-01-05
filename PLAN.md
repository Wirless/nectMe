# NectMe - LAN Network for Games

> **Connect me, but swag** 🚀

A Hamachi-style VPN solution that creates virtual LAN networks for multiplayer games using WireGuard. Players connect through a central VPS hub to play LAN-only games over the internet.

---

## 🎯 Project Overview

**NectMe** enables gamers to:
- Connect to a virtual LAN network over the internet
- Play LAN-only multiplayer games with friends
- Automatically discover peers on the same network
- No port forwarding or complex networking setup required

**Core Philosophy**: Simple, fast, and works. We use WireGuard (battle-tested) and build a control plane around it.

---

## 🏗️ Architecture

```
[ Player A ]──┐
              ├── WireGuard tunnel ──> [ VPS Hub ] <── WireGuard tunnel ──┤
[ Player B ]──┘                                                           │
                                                                          │
[ Player C ]─────────────────────────────────────────────────────────────┘
```

### Key Components

1. **VPS Hub** - Central WireGuard server acting as VPN gateway
2. **Control Plane** - Node.js API managing peers, auth, and configs
3. **Electron Client** - Desktop app for users to connect/disconnect
4. **WireGuard** - The actual VPN tunnel (we control it, don't rewrite it)

### Network Design

- **Virtual Subnet**: `10.10.0.0/24`
- **VPS IP**: `10.10.0.1`
- **Client IPs**: `10.10.0.2+` (dynamically assigned)
- **Protocol**: UDP (fast, works behind NAT)

---

## 📦 Tech Stack

### Backend (VPS)
- **Node.js** (v18+) with Fastify or Express
- **WireGuard** (system package)
- **SQLite** or PostgreSQL (peer management)
- **JWT** (authentication)
- **child_process** (WireGuard CLI control)

### Client (Electron)
- **Electron** (v28+)
- **Node.js** (bundled)
- **WireGuard** (system installation required)
- **React** or **Vue** (UI framework - optional, can start simple)
- **IPC** (Electron ↔ Node communication)

### Infrastructure
- **VPS** (Ubuntu 22.04+ recommended)
- **WireGuard** (kernel module)
- **iptables** (NAT/routing)

---

## 🚀 Implementation Phases

### Phase 1: Core Infrastructure (Day 1)

#### 1.1 VPS Setup
- [ ] Install WireGuard on VPS
- [ ] Configure WireGuard interface (`wg0`)
- [ ] Enable IP forwarding
- [ ] Set up NAT rules (iptables)
- [ ] Test basic WireGuard connectivity

#### 1.2 Control Plane API
- [ ] Initialize Node.js project
- [ ] Set up Fastify/Express server
- [ ] Database schema (users, peers, networks)
- [ ] Authentication endpoints
- [ ] Peer management endpoints
- [ ] WireGuard config generation
- [ ] Dynamic peer addition/removal via `wg` CLI

#### 1.3 Basic Electron Client
- [ ] Initialize Electron project
- [ ] Login/Register UI
- [ ] API client (connect to control plane)
- [ ] WireGuard config download
- [ ] Config file writer
- [ ] `wg-quick` launcher (start/stop tunnel)
- [ ] Connection status indicator

### Phase 2: Network Management (Day 2)

#### 2.1 Multi-Network Support
- [ ] Create/join network rooms
- [ ] Network invitation system
- [ ] Peer discovery API
- [ ] Online status tracking

#### 2.2 Client Enhancements
- [ ] Network list UI
- [ ] Peer list display
- [ ] Connection status monitoring
- [ ] Auto-reconnect logic
- [ ] Tray icon integration

### Phase 3: Polish & UX (Day 3+)

#### 3.1 User Experience
- [ ] Auto-start on boot (optional)
- [ ] System notifications
- [ ] Error handling & user feedback
- [ ] Settings panel
- [ ] Log viewer

#### 3.2 Advanced Features
- [ ] UDP broadcast relay (for broadcast-heavy games)
- [ ] Game detection (optional)
- [ ] Connection quality metrics
- [ ] Bandwidth usage display

---

## 🔧 Detailed Implementation

### VPS WireGuard Configuration

**Base Config** (`/etc/wireguard/wg0.conf`):
```ini
[Interface]
Address = 10.10.0.1/24
ListenPort = 51820
PrivateKey = <server-private-key>
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -A FORWARD -o wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -D FORWARD -o wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE

# Peers added dynamically by Node.js
```

**System Setup**:
```bash
# Enable IP forwarding
echo "net.ipv4.ip_forward=1" >> /etc/sysctl.conf
sysctl -p

# Start WireGuard
wg-quick up wg0
systemctl enable wg-quick@wg0
```

### Control Plane API Endpoints

#### Authentication
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
```

#### Network Management
```
GET    /api/networks
POST   /api/networks/create
POST   /api/networks/:id/join
GET    /api/networks/:id/peers
DELETE /api/networks/:id/leave
```

#### WireGuard Config
```
GET /api/config/:networkId
  → Returns WireGuard config for client
```

#### Peer Management
```
GET /api/peers/:networkId
  → List all peers in network
POST /api/peers/:networkId/heartbeat
  → Update online status
```

### Node.js WireGuard Control

**Add Peer Dynamically**:
```javascript
const { exec } = require('child_process');

async function addPeer(publicKey, allowedIP) {
  const cmd = `wg set wg0 peer ${publicKey} allowed-ips ${allowedIP}/32`;
  await exec(cmd);
}

async function removePeer(publicKey) {
  const cmd = `wg set wg0 peer ${publicKey} remove`;
  await exec(cmd);
}

async function getPeers() {
  const cmd = `wg show wg0`;
  // Parse output to get peer list
}
```

### Electron Client Flow

1. **Login/Register**
   - User enters credentials
   - API call to control plane
   - Store JWT token

2. **Fetch Networks**
   - List available networks
   - Create new or join existing

3. **Download Config**
   - GET `/api/config/:networkId`
   - Receive WireGuard config JSON

4. **Write Config File**
   - Save to `%APPDATA%/NectMe/wg0.conf` (Windows)
   - Or `~/.config/NectMe/wg0.conf` (Linux/Mac)

5. **Start Tunnel**
   ```javascript
   const { exec } = require('child_process');
   exec('wg-quick up wg0', { cwd: configDir });
   ```

6. **Monitor Status**
   - Poll `wg show` for connection status
   - Update UI with peer list
   - Show assigned IP address

7. **Stop Tunnel**
   ```javascript
   exec('wg-quick down wg0', { cwd: configDir });
   ```

### Client WireGuard Config Template

```ini
[Interface]
PrivateKey = <client-private-key>
Address = 10.10.0.X/24
DNS = 8.8.8.8

[Peer]
PublicKey = <server-public-key>
Endpoint = <vps-ip>:51820
AllowedIPs = 10.10.0.0/24
PersistentKeepalive = 25
```

---

## 📁 Project Structure

```
nectMe/
├── server/                 # Control plane (VPS)
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── networks.js
│   │   │   └── peers.js
│   │   ├── services/
│   │   │   ├── wireguard.js  # wg CLI wrapper
│   │   │   ├── config.js     # Config generator
│   │   │   └── ipam.js       # IP assignment
│   │   ├── models/
│   │   │   ├── user.js
│   │   │   ├── network.js
│   │   │   └── peer.js
│   │   └── app.js
│   ├── package.json
│   └── .env
│
├── client/                 # Electron app
│   ├── src/
│   │   ├── main/           # Electron main process
│   │   │   ├── index.js
│   │   │   ├── wireguard.js # wg-quick control
│   │   │   └── api.js       # API client
│   │   ├── renderer/       # UI (React/Vue/vanilla)
│   │   │   ├── components/
│   │   │   ├── Login.jsx
│   │   │   ├── NetworkList.jsx
│   │   │   └── PeerList.jsx
│   │   └── preload.js      # IPC bridge
│   ├── package.json
│   └── electron-builder config
│
├── shared/                 # Shared types/utils
│   └── types.js
│
└── docs/
    ├── SETUP.md
    ├── DEPLOYMENT.md
    └── API.md
```

---

## 🔐 Security Considerations

1. **Authentication**
   - JWT tokens with expiration
   - Secure password hashing (bcrypt)
   - Rate limiting on auth endpoints

2. **WireGuard Keys**
   - Generate keys server-side (or client-side with validation)
   - Store private keys securely (encrypted at rest)
   - Rotate keys periodically

3. **Network Isolation**
   - Each network is isolated (separate WireGuard configs)
   - Network owner can kick peers
   - Private networks (invite-only)

4. **API Security**
   - HTTPS only
   - CORS configuration
   - Input validation
   - SQL injection prevention

---

## 🎮 Game Compatibility

### ✅ Will Work
- Direct IP connection games (most modern games)
- Games with LAN browser
- Games that support manual IP entry
- UDP-based games

### ⚠️ May Need Extra Work
- Broadcast-based discovery (need UDP relay)
- Games requiring multicast
- Some anti-cheat systems (may flag VPN)

### ❌ Won't Work
- Games requiring true LAN (no workaround)
- Some kernel-level anti-cheat (may block VPN)

---

## 🚦 Quick Start (MVP - Get It Working Fast)

### VPS Setup (5 minutes)
```bash
# Install WireGuard
apt update && apt install -y wireguard

# Generate keys
wg genkey | tee /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key

# Create base config
# (see VPS WireGuard Configuration above)

# Enable forwarding
sysctl -w net.ipv4.ip_forward=1
echo "net.ipv4.ip_forward=1" >> /etc/sysctl.conf

# Start WireGuard
wg-quick up wg0
```

### Control Plane (30 minutes)
```bash
cd server
npm init -y
npm install fastify sqlite3 jsonwebtoken bcrypt
# Create basic auth + config endpoint
# Hardcode first network for testing
```

### Electron Client (30 minutes)
```bash
cd client
npm init -y
npm install electron --save-dev
# Create minimal UI: login + connect button
# Hardcode server URL for testing
# Download config, write file, run wg-quick
```

### Test
1. Start server on VPS
2. Run Electron app on two machines
3. Login, join network
4. Check `wg show` - should see peers
5. Ping `10.10.0.1` from clients
6. Try a game!

---

## 📊 Database Schema

### Users
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT,
  created_at TIMESTAMP
);
```

### Networks
```sql
CREATE TABLE networks (
  id INTEGER PRIMARY KEY,
  name TEXT,
  owner_id INTEGER,
  created_at TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id)
);
```

### Peers
```sql
CREATE TABLE peers (
  id INTEGER PRIMARY KEY,
  network_id INTEGER,
  user_id INTEGER,
  public_key TEXT UNIQUE,
  private_key TEXT,  -- Encrypted
  virtual_ip TEXT,
  last_seen TIMESTAMP,
  FOREIGN KEY (network_id) REFERENCES networks(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 🔄 Future Enhancements

### Phase 4: Advanced Networking
- [ ] TURN-style relay for difficult NATs
- [ ] UDP broadcast proxy
- [ ] Multicast support
- [ ] Direct peer-to-peer fallback (STUN)

### Phase 5: Game Integration
- [ ] Auto-detect running games
- [ ] Game-specific profiles
- [ ] Port forwarding rules per game
- [ ] Game server browser integration

### Phase 6: Scale & Reliability
- [ ] Multiple VPS regions
- [ ] Load balancing
- [ ] Health monitoring
- [ ] Auto-failover

---

## 📝 Development Notes

### WireGuard CLI Commands Reference

```bash
# Show status
wg show

# Add peer
wg set wg0 peer <pubkey> allowed-ips <ip>/32

# Remove peer
wg set wg0 peer <pubkey> remove

# Show config
wg showconf wg0

# Generate keys
wg genkey | wg pubkey
```

### Testing Checklist

- [ ] VPS WireGuard starts correctly
- [ ] IP forwarding enabled
- [ ] NAT rules work
- [ ] API creates users
- [ ] API generates configs
- [ ] Client downloads config
- [ ] Client writes config file
- [ ] Client starts tunnel
- [ ] Peers can ping each other
- [ ] Game can connect via IP
- [ ] Multiple peers in same network
- [ ] Peer removal works
- [ ] Reconnection after disconnect

---

## 🐛 Known Limitations

1. **Broadcast Games**: Some games use UDP broadcast for discovery. These need a relay proxy (Phase 3+).

2. **Anti-Cheat**: Some anti-cheat systems may flag VPN traffic. Users may need to whitelist WireGuard.

3. **NAT Traversal**: WireGuard handles most NAT cases, but some restrictive firewalls may still block.

4. **Windows Firewall**: Users may need to allow WireGuard through Windows Firewall.

5. **Admin Rights**: Installing/running WireGuard may require admin privileges.

---

## 📚 Resources

- [WireGuard Documentation](https://www.wireguard.com/)
- [WireGuard Quick Start](https://www.wireguard.com/quickstart/)
- [Electron Documentation](https://www.electronjs.org/)
- [Fastify Documentation](https://www.fastify.io/)

---

## 🎯 Success Criteria

**MVP (Day 1)**:
- ✅ Two players can connect to same network
- ✅ They can ping each other's virtual IPs
- ✅ A simple game (like Minecraft) can connect via IP

**V1.0 (Week 1)**:
- ✅ Multiple networks
- ✅ Peer discovery
- ✅ Stable connections
- ✅ Basic UI

**V2.0 (Month 1)**:
- ✅ Broadcast relay
- ✅ Auto-reconnect
- ✅ Game detection
- ✅ Polished UX

---

**Let's build it! 🚀**

