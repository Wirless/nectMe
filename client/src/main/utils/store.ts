import Store from 'electron-store';

interface StoreSchema {
  token?: string;
  user?: {
    id: string;
    username: string;
    email: string;
  };
  serverUrl?: string;
  lastNetworkId?: string;
}

export const configStore = new Store<StoreSchema>({
  name: 'config',
  defaults: {
    serverUrl: 'http://localhost:3001',
  },
});

