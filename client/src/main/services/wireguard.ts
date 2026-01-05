import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { app } from 'electron';

const execAsync = promisify(exec);

interface WireGuardConfig {
  interface: {
    privateKey: string;
    address: string;
    dns?: string;
  };
  peer: {
    publicKey: string;
    endpoint: string;
    allowedIPs: string;
    persistentKeepalive?: number;
  };
}

interface WireGuardStatus {
  connected: boolean;
  interface?: string;
  publicKey?: string;
  address?: string;
  peers: Array<{
    publicKey: string;
    endpoint?: string;
    allowedIPs: string;
    latestHandshake?: number;
    transferRx?: number;
    transferTx?: number;
  }>;
}

class WireGuardService {
  private configPath: string;
  private interfaceName: string = 'wg0';
  private isConnectedState: boolean = false;
  private currentPeers: WireGuardStatus['peers'] = [];

  constructor() {
    // Determine config directory based on OS
    const userDataPath = app.getPath('userData');
    const configDir = path.join(userDataPath, 'wireguard');
    this.configPath = path.join(configDir, `${this.interfaceName}.conf`);

    // Ensure config directory exists
    this.ensureConfigDir();
  }

  private async ensureConfigDir(): Promise<void> {
    try {
      await fs.mkdir(path.dirname(this.configPath), { recursive: true });
    } catch (error) {
      console.error('Failed to create config directory:', error);
    }
  }

  private getWgQuickCommand(): string {
    const platform = process.platform;
    if (platform === 'win32') {
      // Windows: wg-quick.exe (if installed via installer)
      return 'wg-quick';
    } else if (platform === 'darwin') {
      // macOS: wg-quick (via Homebrew)
      return 'wg-quick';
    } else {
      // Linux: wg-quick
      return 'wg-quick';
    }
  }

  private configToIni(config: WireGuardConfig): string {
    let ini = '[Interface]\n';
    ini += `PrivateKey = ${config.interface.privateKey}\n`;
    ini += `Address = ${config.interface.address}\n`;
    if (config.interface.dns) {
      ini += `DNS = ${config.interface.dns}\n`;
    }
    ini += '\n[Peer]\n';
    ini += `PublicKey = ${config.peer.publicKey}\n`;
    ini += `Endpoint = ${config.peer.endpoint}\n`;
    ini += `AllowedIPs = ${config.peer.allowedIPs}\n`;
    if (config.peer.persistentKeepalive) {
      ini += `PersistentKeepalive = ${config.peer.persistentKeepalive}\n`;
    }
    return ini;
  }

  async connect(config: WireGuardConfig): Promise<void> {
    try {
      // Write config file
      const iniContent = this.configToIni(config);
      await fs.writeFile(this.configPath, iniContent, 'utf8');

      // Start WireGuard
      const wgQuick = this.getWgQuickCommand();
      const command = `${wgQuick} up ${this.interfaceName}`;
      
      // On Windows, we need to run from the config directory
      const cwd = process.platform === 'win32' ? path.dirname(this.configPath) : undefined;
      
      const { stdout, stderr } = await execAsync(command, {
        cwd,
        env: { ...process.env, WG_CONFIG_FILE: this.configPath },
      });

      if (stderr && !stderr.includes('Warning')) {
        console.warn('WireGuard stderr:', stderr);
      }

      this.isConnectedState = true;
    } catch (error: any) {
      this.isConnectedState = false;
      throw new Error(`Failed to connect WireGuard: ${error.message}`);
    }
  }

  async disconnect(): Promise<void> {
    try {
      const wgQuick = this.getWgQuickCommand();
      const command = `${wgQuick} down ${this.interfaceName}`;
      
      const cwd = process.platform === 'win32' ? path.dirname(this.configPath) : undefined;
      
      await execAsync(command, {
        cwd,
        env: { ...process.env, WG_CONFIG_FILE: this.configPath },
      });

      this.isConnectedState = false;
      this.currentPeers = [];
    } catch (error: any) {
      // Ignore errors if already disconnected
      if (!error.message.includes('not found') && !error.message.includes('No such file')) {
        throw new Error(`Failed to disconnect WireGuard: ${error.message}`);
      }
      this.isConnectedState = false;
      this.currentPeers = [];
    }
  }

  async getStatus(): Promise<WireGuardStatus> {
    try {
      if (!this.isConnectedState) {
        return {
          connected: false,
          peers: [],
        };
      }

      // Get WireGuard status
      const { stdout } = await execAsync(`wg show ${this.interfaceName}`);
      
      const status: WireGuardStatus = {
        connected: true,
        interface: this.interfaceName,
        peers: [],
      };

      // Parse wg show output
      const lines = stdout.split('\n');
      let currentPeer: any = null;

      for (const line of lines) {
        if (line.startsWith('interface:')) {
          status.interface = line.split(':')[1].trim();
        } else if (line.startsWith('public key:')) {
          if (currentPeer) {
            status.peers.push(currentPeer);
          }
          currentPeer = {
            publicKey: line.split(':')[1].trim(),
          };
        } else if (line.startsWith('endpoint:')) {
          if (currentPeer) {
            currentPeer.endpoint = line.split(':').slice(1).join(':').trim();
          }
        } else if (line.startsWith('allowed ips:')) {
          if (currentPeer) {
            currentPeer.allowedIPs = line.split(':')[1].trim();
          }
        } else if (line.startsWith('latest handshake:')) {
          if (currentPeer) {
            const handshake = line.split(':')[1].trim();
            if (handshake !== 'None') {
              currentPeer.latestHandshake = parseInt(handshake);
            }
          }
        } else if (line.startsWith('transfer:')) {
          // Parse transfer: 1.23 KiB received, 4.56 KiB sent
          const transferMatch = line.match(/transfer: ([\d.]+ \w+) received, ([\d.]+ \w+) sent/);
          if (transferMatch && currentPeer) {
            currentPeer.transferRx = this.parseTransfer(transferMatch[1]);
            currentPeer.transferTx = this.parseTransfer(transferMatch[2]);
          }
        }
      }

      if (currentPeer) {
        status.peers.push(currentPeer);
      }

      // Get interface address
      try {
        const { stdout: ipOutput } = await execAsync(`wg show ${this.interfaceName} dump`);
        const dumpLines = ipOutput.split('\n');
        if (dumpLines.length > 0) {
          const parts = dumpLines[0].split('\t');
          if (parts.length > 3) {
            status.address = parts[3];
            status.publicKey = parts[0];
          }
        }
      } catch (error) {
        // Ignore
      }

      this.currentPeers = status.peers;
      return status;
    } catch (error: any) {
      // If wg show fails, we're probably not connected
      this.isConnectedState = false;
      return {
        connected: false,
        peers: [],
      };
    }
  }

  private parseTransfer(transfer: string): number {
    const match = transfer.match(/([\d.]+)\s*(\w+)/);
    if (!match) return 0;
    
    const value = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    
    const multipliers: { [key: string]: number } = {
      'b': 1,
      'kb': 1024,
      'mb': 1024 * 1024,
      'gb': 1024 * 1024 * 1024,
    };
    
    return value * (multipliers[unit] || 1);
  }

  getPeers(): WireGuardStatus['peers'] {
    return [...this.currentPeers];
  }

  isConnected(): boolean {
    return this.isConnectedState;
  }

  getConfigPath(): string {
    return this.configPath;
  }
}

export const wireguardService = new WireGuardService();

