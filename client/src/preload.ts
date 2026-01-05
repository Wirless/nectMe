import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Auth
  auth: {
    login: (credentials: { username: string; password: string }) =>
      ipcRenderer.invoke('auth:login', credentials),
    register: (data: { username: string; email: string; password: string }) =>
      ipcRenderer.invoke('auth:register', data),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getUser: () => ipcRenderer.invoke('auth:getUser'),
  },

  // Networks
  networks: {
    list: () => ipcRenderer.invoke('networks:list'),
    create: (name: string) => ipcRenderer.invoke('networks:create', name),
    join: (networkId: string) => ipcRenderer.invoke('networks:join', networkId),
    leave: (networkId: string) => ipcRenderer.invoke('networks:leave', networkId),
    getPeers: (networkId: string) => ipcRenderer.invoke('networks:getPeers', networkId),
  },

  // WireGuard
  wireguard: {
    connect: (networkId: string) => ipcRenderer.invoke('wireguard:connect', networkId),
    disconnect: () => ipcRenderer.invoke('wireguard:disconnect'),
    getStatus: () => ipcRenderer.invoke('wireguard:getStatus'),
    getPeers: () => ipcRenderer.invoke('wireguard:getPeers'),
    getConfig: (networkId: string) => ipcRenderer.invoke('wireguard:getConfig', networkId),
    onStatusUpdate: (callback: (status: any) => void) => {
      ipcRenderer.on('wireguard:status-update', (_, status) => callback(status));
    },
    removeStatusUpdateListener: () => {
      ipcRenderer.removeAllListeners('wireguard:status-update');
    },
  },

  // Config
  config: {
    get: (key: string) => ipcRenderer.invoke('config:get', key),
    set: (key: string, value: any) => ipcRenderer.invoke('config:set', key, value),
    getServerUrl: () => ipcRenderer.invoke('config:getServerUrl'),
    setServerUrl: (url: string) => ipcRenderer.invoke('config:setServerUrl', url),
  },
});

// Type definitions for TypeScript
declare global {
  interface Window {
    electronAPI: {
      auth: {
        login: (credentials: { username: string; password: string }) => Promise<any>;
        register: (data: { username: string; email: string; password: string }) => Promise<any>;
        logout: () => Promise<any>;
        getUser: () => Promise<any>;
      };
      networks: {
        list: () => Promise<any>;
        create: (name: string) => Promise<any>;
        join: (networkId: string) => Promise<any>;
        leave: (networkId: string) => Promise<any>;
        getPeers: (networkId: string) => Promise<any>;
      };
      wireguard: {
        connect: (networkId: string) => Promise<any>;
        disconnect: () => Promise<any>;
        getStatus: () => Promise<any>;
        getPeers: () => Promise<any>;
        getConfig: (networkId: string) => Promise<any>;
        onStatusUpdate: (callback: (status: any) => void) => void;
        removeStatusUpdateListener: () => void;
      };
      config: {
        get: (key: string) => Promise<any>;
        set: (key: string, value: any) => Promise<any>;
        getServerUrl: () => Promise<string>;
        setServerUrl: (url: string) => Promise<any>;
      };
    };
  }
}

