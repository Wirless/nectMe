#!/bin/bash
set -e

if [ -z "$1" ]; then
  echo "❌ Usage: $0 <SERVER_IP>"
  exit 1
fi

SERVER_IP=$1
WG_INTERFACE="wg0"
WG_PORT=51820
WG_DIR="/etc/wireguard"
WG_CONFIG="$WG_DIR/$WG_INTERFACE.conf"

echo "🔐 Setting up WireGuard..."

# Check if WireGuard is installed
if ! command -v wg &> /dev/null; then
  echo "❌ WireGuard is not installed. Run install-dependencies.sh first."
  exit 1
fi

# Create WireGuard directory
mkdir -p "$WG_DIR"
chmod 700 "$WG_DIR"

# Generate keys if they don't exist
if [ ! -f "$WG_DIR/server_private.key" ]; then
  echo "   Generating server keys..."
  wg genkey | tee "$WG_DIR/server_private.key" | wg pubkey > "$WG_DIR/server_public.key"
  chmod 600 "$WG_DIR/server_private.key"
  chmod 644 "$WG_DIR/server_public.key"
fi

SERVER_PRIVATE_KEY=$(cat "$WG_DIR/server_private.key")
SERVER_PUBLIC_KEY=$(cat "$WG_DIR/server_public.key")

# Get network interface (usually eth0 or ens3)
NET_INTERFACE=$(ip route | grep default | awk '{print $5}' | head -n1)
if [ -z "$NET_INTERFACE" ]; then
  NET_INTERFACE="eth0"
fi

echo "   Using network interface: $NET_INTERFACE"

# Create WireGuard config
echo "   Creating WireGuard configuration..."
cat > "$WG_CONFIG" <<EOF
[Interface]
Address = 10.10.0.1/24
ListenPort = $WG_PORT
PrivateKey = $SERVER_PRIVATE_KEY

# NAT and forwarding rules
PostUp = iptables -A FORWARD -i $WG_INTERFACE -j ACCEPT; iptables -A FORWARD -o $WG_INTERFACE -j ACCEPT; iptables -t nat -A POSTROUTING -o $NET_INTERFACE -j MASQUERADE
PostDown = iptables -D FORWARD -i $WG_INTERFACE -j ACCEPT; iptables -D FORWARD -o $WG_INTERFACE -j ACCEPT; iptables -t nat -D POSTROUTING -o $NET_INTERFACE -j MASQUERADE

# Peers will be added dynamically by the Node.js server
EOF

chmod 600 "$WG_CONFIG"

# Configure firewall rules
echo "   Configuring firewall rules..."
# Allow WireGuard port
if command -v ufw &> /dev/null; then
  ufw allow $WG_PORT/udp
  echo "   ✅ UFW rule added"
elif command -v firewall-cmd &> /dev/null; then
  firewall-cmd --permanent --add-port=$WG_PORT/udp
  firewall-cmd --reload
  echo "   ✅ Firewalld rule added"
else
  echo "   ⚠️  No firewall manager detected. Make sure port $WG_PORT/udp is open."
fi

# Start WireGuard
echo "   Starting WireGuard..."
if systemctl is-active --quiet wg-quick@$WG_INTERFACE; then
  echo "   WireGuard is already running, reloading..."
  wg-quick down $WG_INTERFACE || true
fi

wg-quick up $WG_INTERFACE

# Enable WireGuard on boot
systemctl enable wg-quick@$WG_INTERFACE

# Save iptables rules
if command -v netfilter-persistent &> /dev/null; then
  netfilter-persistent save || true
fi

echo ""
echo "✅ WireGuard setup complete!"
echo ""
echo "Server Public Key: $SERVER_PUBLIC_KEY"
echo "Server Endpoint: $SERVER_IP:$WG_PORT"
echo ""
echo "⚠️  IMPORTANT: Add these to your .env file:"
echo "   WG_SERVER_PRIVATE_KEY=$SERVER_PRIVATE_KEY"
echo "   WG_SERVER_PUBLIC_KEY=$SERVER_PUBLIC_KEY"
echo "   WG_SERVER_ENDPOINT=$SERVER_IP:$WG_PORT"
echo ""

