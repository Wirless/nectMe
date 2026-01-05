import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron';
import path from 'path';
import { wireguardService } from './services/wireguard';
import { apiService } from './services/api';
import { configStore } from './utils/store';

const isDev = process.env.NODE_ENV === 'development';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, isDev ? '../preload.js' : '../preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
    icon: path.join(__dirname, '../../build/icon.png'),
    show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('minimize', (event: Electron.Event) => {
    if (process.platform === 'darwin') {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('close', (event: Electron.Event) => {
    if (process.platform === 'darwin' && !isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });
}

function createTray(): void {
  const iconPath = path.join(__dirname, '../../build/icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show NectMe',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    {
      label: 'Disconnect',
      enabled: false, // Will be updated based on connection status
      click: async () => {
        await wireguardService.disconnect();
        updateTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip('NectMe - LAN Network for Games');
  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
}

function updateTrayMenu(): void {
  if (!tray) return;
  
  const isConnected = wireguardService.isConnected();
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show NectMe',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    {
      label: isConnected ? 'Disconnect' : 'Connect',
      click: async () => {
        if (isConnected) {
          await wireguardService.disconnect();
        } else {
          // Trigger connect from UI
          mainWindow?.webContents.send('tray-connect-request');
        }
        updateTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

// IPC Handlers
function setupIpcHandlers(): void {
  // Auth
  ipcMain.handle('auth:login', async (_, credentials: { username: string; password: string }) => {
    try {
      const response = await apiService.login(credentials.username, credentials.password);
      configStore.set('token', response.token);
      configStore.set('user', response.user);
      return { success: true, data: response };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth:register', async (_, data: { username: string; email: string; password: string }) => {
    try {
      const response = await apiService.register(data.username, data.email, data.password);
      configStore.set('token', response.token);
      configStore.set('user', response.user);
      return { success: true, data: response };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth:logout', async () => {
    configStore.delete('token');
    configStore.delete('user');
    await wireguardService.disconnect();
    return { success: true };
  });

  ipcMain.handle('auth:getUser', () => {
    return configStore.get('user') || null;
  });

  // Networks
  ipcMain.handle('networks:list', async () => {
    try {
      const networks = await apiService.getNetworks();
      return { success: true, data: networks };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('networks:create', async (_, name: string) => {
    try {
      const network = await apiService.createNetwork(name);
      return { success: true, data: network };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('networks:join', async (_, networkId: string) => {
    try {
      const network = await apiService.joinNetwork(networkId);
      return { success: true, data: network };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('networks:getPeers', async (_, networkId: string) => {
    try {
      const peers = await apiService.getPeers(networkId);
      return { success: true, data: peers };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('networks:leave', async (_, networkId: string) => {
    try {
      await apiService.leaveNetwork(networkId);
      await wireguardService.disconnect();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  // WireGuard Config
  ipcMain.handle('wireguard:getConfig', async (_, networkId: string) => {
    try {
      const config = await apiService.getConfig(networkId);
      return { success: true, data: config };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  // WireGuard Control
  ipcMain.handle('wireguard:connect', async (_, networkId: string) => {
    try {
      const config = await apiService.getConfig(networkId);
      await wireguardService.connect(config);
      updateTrayMenu();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('wireguard:disconnect', async () => {
    try {
      await wireguardService.disconnect();
      updateTrayMenu();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('wireguard:getStatus', async () => {
    try {
      const status = await wireguardService.getStatus();
      return { success: true, data: status };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('wireguard:getPeers', async () => {
    try {
      const peers = wireguardService.getPeers();
      return { success: true, data: peers };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  // Config
  ipcMain.handle('config:get', (_, key: string) => {
    return configStore.get(key);
  });

  ipcMain.handle('config:set', (_, key: string, value: any) => {
    configStore.set(key, value);
    return { success: true };
  });

  ipcMain.handle('config:getServerUrl', () => {
    return configStore.get('serverUrl', 'http://localhost:3001');
  });

  ipcMain.handle('config:setServerUrl', (_, url: string) => {
    configStore.set('serverUrl', url);
    apiService.setBaseUrl(url);
    return { success: true };
  });
}

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  createTray();
  setupIpcHandlers();

  // Initialize API service with stored URL
  const serverUrl = configStore.get('serverUrl', 'http://localhost:3001');
  apiService.setBaseUrl(serverUrl);

  // Set auth token if exists
  const token = configStore.get('token');
  if (token) {
    apiService.setAuthToken(token);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow?.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  wireguardService.disconnect().catch(console.error);
});

// Periodic status updates
setInterval(() => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    wireguardService.getStatus().then((status) => {
      mainWindow?.webContents.send('wireguard:status-update', status);
    }).catch(() => {
      // Ignore errors
    });
  }
  updateTrayMenu();
}, 5000);

