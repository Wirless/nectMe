#!/bin/bash
set -e

echo "📦 Installing system dependencies..."

# Update package list
apt-get update

# Install Node.js 20.x
if ! command -v node &> /dev/null; then
  echo "   Installing Node.js..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
else
  echo "   ✅ Node.js already installed: $(node --version)"
fi

# Install WireGuard
if ! command -v wg &> /dev/null; then
  echo "   Installing WireGuard..."
  apt-get install -y wireguard wireguard-tools
else
  echo "   ✅ WireGuard already installed: $(wg --version)"
fi

# Install other dependencies
echo "   Installing additional packages..."
apt-get install -y \
  curl \
  wget \
  sqlite3 \
  iptables \
  netfilter-persistent \
  iptables-persistent

# Enable IP forwarding
echo "   Enabling IP forwarding..."
if ! grep -q "net.ipv4.ip_forward=1" /etc/sysctl.conf; then
  echo "net.ipv4.ip_forward=1" >> /etc/sysctl.conf
fi
sysctl -p

echo "✅ Dependencies installed"

