# NectMe Client - Quick Start

## Prerequisites

1. **Node.js 18+** - [Download](https://nodejs.org/)
2. **WireGuard** - Must be installed and accessible via command line
   - **Windows**: Download from [wireguard.com/install](https://www.wireguard.com/install/)
   - **macOS**: `brew install wireguard-tools`
   - **Linux**: `apt install wireguard` (or equivalent)

## Installation

```bash
cd client
npm install
```

## Development

```bash
# Start development server (runs both Vite and Electron)
npm run dev
```

This will:
- Start Vite dev server on `http://localhost:3000`
- Launch Electron with hot reload
- Open DevTools automatically

## Building

```bash
# Build TypeScript and React
npm run build

# Package for your platform
npm run package        # All platforms
npm run package:win    # Windows
npm run package:mac    # macOS
npm run package:linux  # Linux
```

## Project Structure

```
client/
├── src/
│   ├── main/              # Electron main process (Node.js)
│   │   ├── index.ts       # App entry point
│   │   ├── services/      # Business logic
│   │   │   ├── wireguard.ts  # WireGuard tunnel control
│   │   │   └── api.ts         # API client
│   │   └── utils/
│   │       └── store.ts       # Config storage
│   ├── renderer/          # React UI (browser process)
│   │   ├── components/    # React components
│   │   ├── styles/        # CSS files
│   │   └── main.tsx       # React entry point
│   └── preload.ts         # IPC bridge (secure context)
├── dist/                  # Compiled output
└── release/               # Packaged applications
```

## Key Features

### Main Process (Node.js)
- Window management
- System tray integration
- WireGuard control via `wg-quick`
- API communication
- Config storage (electron-store)

### Renderer Process (React)
- Login/Register UI
- Network management
- Connection status
- Peer list
- Settings

### IPC Communication
All communication between renderer and main process goes through the secure `preload.ts` bridge, exposing only the necessary APIs via `window.electronAPI`.

## Configuration

The app stores data in:
- **Config**: `%APPDATA%/nectme/config.json` (or equivalent on Mac/Linux)
- **WireGuard configs**: `%APPDATA%/nectme/wireguard/wg0.conf`

## Important Notes

1. **node_modules are NOT packed into asar** - This is intentional to avoid Electron issues with native modules
2. **WireGuard must be installed** - The app calls `wg-quick` command directly
3. **Admin/Root may be required** - WireGuard tunnel management often needs elevated privileges
4. **Server URL** - Defaults to `http://localhost:3001`, changeable in Settings

## Troubleshooting

### WireGuard not found
- Ensure WireGuard is installed and in your PATH
- On Windows, you may need to add WireGuard to system PATH
- Try running `wg-quick --version` in terminal

### Build fails
- Ensure all dependencies are installed: `npm install`
- Check Node.js version: `node --version` (should be 18+)
- Clear cache: `rm -rf node_modules dist && npm install`

### App won't connect
- Check server URL in Settings
- Verify the control plane server is running
- Check firewall settings
- Ensure WireGuard is not blocked by antivirus

## Development Tips

- Use React DevTools in Electron DevTools
- Check main process logs in terminal
- IPC calls are logged in DevTools console
- WireGuard status updates every 5 seconds

