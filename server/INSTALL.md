# 🐸 NectMe Server - Complete Installation Guide

**Lay like a frog on a leaf** - Everything automated! 🚀

## Quick Start (One Command)

```bash
sudo bash scripts/install.sh
```

That's it! The script will:
- ✅ Install all dependencies (Node.js, WireGuard, etc.)
- ✅ Configure WireGuard automatically
- ✅ Set up the database
- ✅ Create systemd service
- ✅ Start the server

## What Gets Installed

### System Packages
- Node.js 20.x
- WireGuard & WireGuard tools
- SQLite3
- iptables & netfilter-persistent

### Application
- NectMe Control Plane Server
- SQLite database at `/var/lib/nectme/nectme.db`
- Systemd service: `nectme.service`

### Network Configuration
- WireGuard interface: `wg0`
- Virtual subnet: `10.10.0.0/24`
- Server IP: `10.10.0.1`
- Port: `51820/udp`

## Manual Steps (If Needed)

### 1. Get Your Server IP

The script will try to auto-detect, but you can set it manually:

```bash
export SERVER_IP="your.vps.ip.address"
```

### 2. Run Installation

```bash
cd /path/to/nectme/server
sudo bash scripts/install.sh
```

### 3. Verify Installation

```bash
# Check service status
sudo systemctl status nectme

# Check WireGuard
sudo wg show

# Test API
curl http://localhost:3001/health
```

## Configuration

### Environment Variables

Edit `/path/to/nectme/server/.env`:

```bash
# Server
PORT=3001
HOST=0.0.0.0

# JWT Secret (auto-generated)
JWT_SECRET=...

# Server IP
SERVER_IP=your.vps.ip.address

# WireGuard (auto-configured)
WG_SERVER_PUBLIC_KEY=...
WG_SERVER_ENDPOINT=...
```

### Firewall

Make sure port `51820/udp` is open:

```bash
# UFW
sudo ufw allow 51820/udp

# Firewalld
sudo firewall-cmd --permanent --add-port=51820/udp
sudo firewall-cmd --reload

# iptables (if using directly)
sudo iptables -A INPUT -p udp --dport 51820 -j ACCEPT
```

## Service Management

```bash
# Start
sudo systemctl start nectme

# Stop
sudo systemctl stop nectme

# Restart
sudo systemctl restart nectme

# Status
sudo systemctl status nectme

# Enable on boot
sudo systemctl enable nectme

# View logs
sudo journalctl -u nectme -f
```

## Troubleshooting

### Service Won't Start

```bash
# Check logs
sudo journalctl -u nectme -n 50

# Check if port is in use
sudo netstat -tulpn | grep 3001

# Check WireGuard
sudo wg show
sudo systemctl status wg-quick@wg0
```

### WireGuard Issues

```bash
# Check WireGuard status
sudo wg show wg0

# Restart WireGuard
sudo wg-quick down wg0
sudo wg-quick up wg0

# Check routing
ip route show
```

### Database Issues

```bash
# Check database location
ls -la /var/lib/nectme/

# Reinitialize (WARNING: deletes data)
sudo rm /var/lib/nectme/nectme.db
cd /path/to/nectme/server
npm run migrate
```

## API Testing

### Register User

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'
```

### Create Network (with token)

```bash
TOKEN="your-jwt-token-here"

curl -X POST http://localhost:3001/api/networks/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name": "My Gaming Network"}'
```

## Next Steps

1. ✅ Server is running
2. ✅ Configure your Electron client to point to: `http://YOUR_VPS_IP:3001`
3. ✅ Test registration and network creation
4. ✅ Connect clients and test WireGuard tunnel

## Security Notes

⚠️ **Important:**
- Change `JWT_SECRET` in production
- Use HTTPS in production (setup reverse proxy with nginx)
- Restrict firewall to only necessary ports
- Regularly update system packages

## Support

Check logs:
```bash
sudo journalctl -u nectme -f
```

View WireGuard peers:
```bash
sudo wg show wg0
```

---

**Now you can lay like a frog on a leaf! 🐸🍃**

