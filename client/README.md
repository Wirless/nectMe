# NectMe Client

Electron desktop application for connecting to NectMe virtual LAN networks.

## Development

### Prerequisites

- Node.js 18+
- WireGuard installed on your system
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev
```

This will:
- Start the Vite dev server for the renderer process
- Launch Electron with hot reload

### Building

```bash
# Build for production
npm run build

# Package for your platform
npm run package        # All platforms
npm run package:win    # Windows only
npm run package:mac    # macOS only
npm run package:linux  # Linux only
```

## Project Structure

```
client/
├── src/
│   ├── main/              # Electron main process
│   │   ├── index.ts       # Main entry point
│   │   └── services/      # Business logic
│   │       ├── wireguard.ts
│   │       └── api.ts
│   ├── renderer/          # React UI
│   │   ├── components/
│   │   ├── styles/
│   │   └── main.tsx
│   └── preload.ts         # IPC bridge
├── dist/                  # Build output
└── release/               # Packaged apps
```

## Features

- User authentication (login/register)
- Network management (create/join networks)
- WireGuard tunnel control
- Real-time connection status
- Peer list display
- Settings management

## Configuration

The app stores configuration in:
- **Windows**: `%APPDATA%/nectme/config.json`
- **macOS**: `~/Library/Application Support/nectme/config.json`
- **Linux**: `~/.config/nectme/config.json`

WireGuard configs are stored in the same directory under `wireguard/wg0.conf`.

## Notes

- The build is configured to **NOT** pack `node_modules` into asar (as requested)
- WireGuard must be installed and accessible via `wg-quick` command
- The app requires admin/root privileges to manage WireGuard tunnels

