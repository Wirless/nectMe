#!/bin/bash
set -e

echo "=========================================="
echo "  NectMe Server - Complete Installation"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
  echo "❌ Please run as root (use sudo)"
  exit 1
fi

# Get server IP
echo "🌐 Detecting server IP..."
SERVER_IP=$(curl -s ifconfig.me || curl -s ifconfig.co || echo "YOUR_VPS_IP")
echo "   Detected IP: $SERVER_IP"
read -p "   Is this correct? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  read -p "   Enter your server IP: " SERVER_IP
fi

# Install dependencies
echo ""
echo "📦 Installing system dependencies..."
bash "$(dirname "$0")/install-dependencies.sh"

# Setup WireGuard
echo ""
echo "🔐 Setting up WireGuard..."
bash "$(dirname "$0")/setup-wireguard.sh" "$SERVER_IP"

# Setup Node.js application
echo ""
echo "📝 Setting up Node.js application..."
cd "$(dirname "$0")/.."

# Install npm dependencies
if [ ! -d "node_modules" ]; then
  echo "   Installing npm packages..."
  npm install
fi

# Create .env file
if [ ! -f ".env" ]; then
  echo "   Creating .env file..."
  cp .env.example .env
  
  # Generate JWT secret
  JWT_SECRET=$(openssl rand -hex 32)
  sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
  
  # Set server IP
  sed -i "s/SERVER_IP=.*/SERVER_IP=$SERVER_IP/" .env
  
  # Get WireGuard server keys
  WG_PRIVATE=$(wg genkey)
  WG_PUBLIC=$(echo "$WG_PRIVATE" | wg pubkey)
  sed -i "s|WG_SERVER_PRIVATE_KEY=.*|WG_SERVER_PRIVATE_KEY=$WG_PRIVATE|" .env
  sed -i "s|WG_SERVER_PUBLIC_KEY=.*|WG_SERVER_PUBLIC_KEY=$WG_PUBLIC|" .env
  sed -i "s|WG_SERVER_ENDPOINT=.*|WG_SERVER_ENDPOINT=$SERVER_IP:51820|" .env
  
  echo "   ✅ .env file created"
else
  echo "   ⚠️  .env file already exists, skipping..."
fi

# Initialize database
echo ""
echo "💾 Initializing database..."
npm run migrate || node src/db/database.js

# Create systemd service
echo ""
echo "⚙️  Creating systemd service..."
cat > /etc/systemd/system/nectme.service <<EOF
[Unit]
Description=NectMe Control Plane Server
After=network.target wireguard.service

[Service]
Type=simple
User=root
WorkingDirectory=$(pwd)
Environment="NODE_ENV=production"
ExecStart=$(which node) $(pwd)/src/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd
systemctl daemon-reload

# Enable and start service
echo ""
echo "🚀 Starting NectMe service..."
systemctl enable nectme
systemctl start nectme

# Wait a moment for service to start
sleep 2

# Check status
if systemctl is-active --quiet nectme; then
  echo ""
  echo "=========================================="
  echo "  ✅ Installation Complete!"
  echo "=========================================="
  echo ""
  echo "Server is running on: http://$SERVER_IP:3001"
  echo ""
  echo "Useful commands:"
  echo "  sudo systemctl status nectme  - Check status"
  echo "  sudo systemctl restart nectme  - Restart server"
  echo "  sudo journalctl -u nectme -f  - View logs"
  echo ""
  echo "API Health Check:"
  echo "  curl http://localhost:3001/health"
  echo ""
else
  echo ""
  echo "❌ Service failed to start. Check logs:"
  echo "   sudo journalctl -u nectme -n 50"
  exit 1
fi

