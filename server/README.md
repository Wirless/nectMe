# NectMe Server

Control plane server for managing WireGuard VPN networks.

## Quick Start

Run the automated setup script:

```bash
sudo bash scripts/install.sh
```

This will:
- Install all dependencies (Node.js, WireGuard, etc.)
- Configure WireGuard
- Set up the database
- Configure system services
- Start the server

## Manual Setup

### 1. Install Dependencies

```bash
sudo bash scripts/install-dependencies.sh
```

### 2. Setup WireGuard

```bash
sudo bash scripts/setup-wireguard.sh
```

### 3. Configure Environment

```bash
cp .env.example .env
nano .env  # Edit with your settings
```

### 4. Install Node Dependencies

```bash
npm install
```

### 5. Initialize Database

```bash
npm run migrate
```

### 6. Start Server

```bash
npm start
```

Or use systemd:

```bash
sudo systemctl start nectme
sudo systemctl enable nectme
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Networks
- `GET /api/networks` - List all networks
- `POST /api/networks/create` - Create network
- `POST /api/networks/:id/join` - Join network
- `DELETE /api/networks/:id/leave` - Leave network
- `GET /api/networks/:id/peers` - Get network peers

### Config
- `GET /api/config/:networkId` - Get WireGuard config

### Peers
- `POST /api/peers/:networkId/heartbeat` - Update online status

## Environment Variables

See `.env.example` for all configuration options.

## Database

SQLite database stored at `/var/lib/nectme/nectme.db` by default.

## Systemd Service

Service file: `/etc/systemd/system/nectme.service`

Manage with:
```bash
sudo systemctl start nectme
sudo systemctl stop nectme
sudo systemctl status nectme
sudo systemctl enable nectme
```

## Logs

```bash
# Systemd logs
sudo journalctl -u nectme -f

# Application logs
tail -f /var/log/nectme/app.log
```

