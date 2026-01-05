import axios, { AxiosInstance, AxiosError } from 'axios';

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

interface Network {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
}

interface Peer {
  id: string;
  userId: string;
  username: string;
  virtualIp: string;
  publicKey: string;
  lastSeen: string;
  online: boolean;
}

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

class ApiService {
  private axiosInstance: AxiosInstance;
  private baseUrl: string = 'http://localhost:3001';

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = this.getStoredToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          this.clearStoredToken();
        }
        return Promise.reject(error);
      }
    );
  }

  setBaseUrl(url: string): void {
    this.baseUrl = url;
    this.axiosInstance.defaults.baseURL = url;
  }

  setAuthToken(token: string): void {
    this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  private getStoredToken(): string | null {
    // This will be handled by electron-store in the main process
    return null;
  }

  private clearStoredToken(): void {
    // This will be handled by electron-store in the main process
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    const response = await this.axiosInstance.post<LoginResponse>('/api/auth/login', {
      username,
      password,
    });
    return response.data;
  }

  async register(username: string, email: string, password: string): Promise<LoginResponse> {
    const response = await this.axiosInstance.post<LoginResponse>('/api/auth/register', {
      username,
      email,
      password,
    });
    return response.data;
  }

  async getNetworks(): Promise<Network[]> {
    const response = await this.axiosInstance.get<Network[]>('/api/networks');
    return response.data;
  }

  async createNetwork(name: string): Promise<Network> {
    const response = await this.axiosInstance.post<Network>('/api/networks/create', {
      name,
    });
    return response.data;
  }

  async joinNetwork(networkId: string): Promise<Network> {
    const response = await this.axiosInstance.post<Network>(`/api/networks/${networkId}/join`);
    return response.data;
  }

  async leaveNetwork(networkId: string): Promise<void> {
    await this.axiosInstance.delete(`/api/networks/${networkId}/leave`);
  }

  async getPeers(networkId: string): Promise<Peer[]> {
    const response = await this.axiosInstance.get<Peer[]>(`/api/networks/${networkId}/peers`);
    return response.data;
  }

  async getConfig(networkId: string): Promise<WireGuardConfig> {
    const response = await this.axiosInstance.get<WireGuardConfig>(`/api/config/${networkId}`);
    return response.data;
  }

  async sendHeartbeat(networkId: string): Promise<void> {
    await this.axiosInstance.post(`/api/peers/${networkId}/heartbeat`);
  }
}

export const apiService = new ApiService();

