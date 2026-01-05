import React, { useState, useEffect } from 'react';
import './ConnectionStatus.css';

interface ConnectionStatusProps {
  status: any;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ status }) => {
  const [peers, setPeers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status?.connected) {
      setPeers(status.peers || []);
      setLoading(false);
    } else {
      setPeers([]);
      setLoading(false);
    }
  }, [status]);

  if (!status || !status.connected) {
    return (
      <div className="connection-status">
        <div className="status-card disconnected">
          <div className="status-indicator offline"></div>
          <h2>Not Connected</h2>
          <p>Connect to a network to see status information.</p>
        </div>
      </div>
    );
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  return (
    <div className="connection-status">
      <div className="status-card connected">
        <div className="status-indicator online"></div>
        <h2>Connected</h2>
        <div className="status-details">
          <div className="status-item">
            <span className="label">Interface:</span>
            <span className="value">{status.interface || 'wg0'}</span>
          </div>
          {status.address && (
            <div className="status-item">
              <span className="label">Your IP:</span>
              <span className="value">{status.address}</span>
            </div>
          )}
        </div>
      </div>

      <div className="peers-section">
        <h3>Peers ({peers.length})</h3>
        {peers.length === 0 ? (
          <div className="empty-peers">
            <p>No peers connected yet.</p>
          </div>
        ) : (
          <div className="peers-list">
            {peers.map((peer, index) => (
              <div key={index} className="peer-card">
                <div className="peer-header">
                  <div className="peer-id">
                    {peer.publicKey.substring(0, 16)}...
                  </div>
                  {peer.latestHandshake && (
                    <span className="peer-status online">Online</span>
                  )}
                </div>
                <div className="peer-details">
                  {peer.endpoint && (
                    <div className="peer-detail">
                      <span className="label">Endpoint:</span>
                      <span className="value">{peer.endpoint}</span>
                    </div>
                  )}
                  <div className="peer-detail">
                    <span className="label">Allowed IPs:</span>
                    <span className="value">{peer.allowedIPs}</span>
                  </div>
                  {peer.latestHandshake && (
                    <div className="peer-detail">
                      <span className="label">Last Handshake:</span>
                      <span className="value">
                        {formatTime(peer.latestHandshake)}
                      </span>
                    </div>
                  )}
                  {(peer.transferRx || peer.transferTx) && (
                    <div className="peer-detail">
                      <span className="label">Transfer:</span>
                      <span className="value">
                        ↓ {formatBytes(peer.transferRx || 0)} ↑{' '}
                        {formatBytes(peer.transferTx || 0)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectionStatus;

