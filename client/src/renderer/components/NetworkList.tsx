import React, { useState, useEffect } from 'react';
import './NetworkList.css';

interface Network {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
}

const NetworkList: React.FC = () => {
  const [networks, setNetworks] = useState<Network[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newNetworkName, setNewNetworkName] = useState('');
  const [connectedNetworkId, setConnectedNetworkId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    loadNetworks();
    checkConnection();
  }, []);

  const loadNetworks = async () => {
    try {
      setLoading(true);
      const result = await window.electronAPI.networks.list();
      if (result.success) {
        setNetworks(result.data);
      } else {
        setError(result.error || 'Failed to load networks');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const checkConnection = async () => {
    try {
      const result = await window.electronAPI.wireguard.getStatus();
      if (result.success && result.data.connected) {
        // Try to determine which network we're connected to
        // This would ideally be stored in config
        const lastNetworkId = await window.electronAPI.config.get('lastNetworkId');
        if (lastNetworkId) {
          setConnectedNetworkId(lastNetworkId);
        }
      }
    } catch (error) {
      console.error('Failed to check connection:', error);
    }
  };

  const handleCreateNetwork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNetworkName.trim()) return;

    try {
      const result = await window.electronAPI.networks.create(newNetworkName);
      if (result.success) {
        setShowCreateModal(false);
        setNewNetworkName('');
        await loadNetworks();
      } else {
        setError(result.error || 'Failed to create network');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    }
  };

  const handleConnect = async (networkId: string) => {
    try {
      setConnecting(networkId);
      setError(null);

      // First join the network if not already joined
      const joinResult = await window.electronAPI.networks.join(networkId);
      if (!joinResult.success) {
        throw new Error(joinResult.error || 'Failed to join network');
      }

      // Then connect WireGuard
      const connectResult = await window.electronAPI.wireguard.connect(networkId);
      if (connectResult.success) {
        setConnectedNetworkId(networkId);
        await window.electronAPI.config.set('lastNetworkId', networkId);
      } else {
        throw new Error(connectResult.error || 'Failed to connect');
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed');
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async () => {
    try {
      const result = await window.electronAPI.wireguard.disconnect();
      if (result.success) {
        setConnectedNetworkId(null);
        await window.electronAPI.config.set('lastNetworkId', '');
      } else {
        setError(result.error || 'Failed to disconnect');
      }
    } catch (err: any) {
      setError(err.message || 'Disconnect failed');
    }
  };

  if (loading) {
    return (
      <div className="network-list-loading">
        <div className="loading-spinner"></div>
        <p>Loading networks...</p>
      </div>
    );
  }

  return (
    <div className="network-list">
      <div className="network-list-header">
        <h2>Networks</h2>
        <button
          className="create-button"
          onClick={() => setShowCreateModal(true)}
        >
          + Create Network
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {networks.length === 0 ? (
        <div className="empty-state">
          <p>No networks yet. Create one to get started!</p>
        </div>
      ) : (
        <div className="network-grid">
          {networks.map((network) => (
            <div key={network.id} className="network-card">
              <div className="network-card-header">
                <h3>{network.name}</h3>
                {connectedNetworkId === network.id && (
                  <span className="connected-badge">Connected</span>
                )}
              </div>
              <div className="network-card-actions">
                {connectedNetworkId === network.id ? (
                  <button
                    className="disconnect-button"
                    onClick={handleDisconnect}
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    className="connect-button"
                    onClick={() => handleConnect(network.id)}
                    disabled={connecting === network.id}
                  >
                    {connecting === network.id ? 'Connecting...' : 'Connect'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Create Network</h3>
            <form onSubmit={handleCreateNetwork}>
              <input
                type="text"
                placeholder="Network name"
                value={newNetworkName}
                onChange={(e) => setNewNetworkName(e.target.value)}
                autoFocus
                required
              />
              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NetworkList;

