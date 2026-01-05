# 🐸 Quick Start - Lay Like a Frog on a Leaf

## One Command Installation

```bash
sudo bash scripts/install.sh
```

The script will:
1. Auto-detect your server IP (or ask you)
2. Install all dependencies
3. Configure WireGuard
4. Set up the database
5. Start the service

## After Installation

### 1. Get Your Server Info

```bash
# Server IP (for client configuration)
curl ifconfig.me

# Check service status
sudo systemctl status nectme

# View logs
sudo journalctl -u nectme -f
```

### 2. Configure Your Electron Client

In the Electron app Settings:
- Server URL: `http://YOUR_VPS_IP:3001`

### 3. Test It

1. Register a user in the Electron app
2. Create a network
3. Connect to the network
4. Check WireGuard: `sudo wg show wg0`

## That's It! 🎉

Your server is ready. Users can now:
- Register accounts
- Create/join networks
- Get WireGuard configs
- Connect via VPN

## Troubleshooting

```bash
# Service not running?
sudo systemctl restart nectme

# WireGuard not working?
sudo wg-quick down wg0
sudo wg-quick up wg0

# Check everything
sudo systemctl status nectme
sudo wg show wg0
curl http://localhost:3001/health
```

---

**Now you can lay like a frog on a leaf! 🐸🍃**

