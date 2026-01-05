import React, { useState, useEffect } from 'react';
import NetworkList from './NetworkList';
import ConnectionStatus from './ConnectionStatus';
import Settings from './Settings';
import './Dashboard.css';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'networks' | 'status' | 'settings'>('networks');
  const [connectionStatus, setConnectionStatus] = useState<any>(null);

  useEffect(() => {
    // Poll connection status
    const interval = setInterval(async () => {
      try {
        const result = await window.electronAPI.wireguard.getStatus();
        if (result.success) {
          setConnectionStatus(result.data);
        }
      } catch (error) {
        console.error('Failed to get status:', error);
      }
    }, 2000);

    // Listen for status updates
    window.electronAPI.wireguard.onStatusUpdate((status) => {
      setConnectionStatus(status);
    });

    return () => {
      clearInterval(interval);
      window.electronAPI.wireguard.removeStatusUpdateListener();
    };
  }, []);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>NectMe</h1>
          <span className="username">@{user.username}</span>
        </div>
        <div className="header-right">
          <button className="logout-button" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <nav className="dashboard-nav">
          <button
            className={`nav-button ${activeTab === 'networks' ? 'active' : ''}`}
            onClick={() => setActiveTab('networks')}
          >
            Networks
          </button>
          <button
            className={`nav-button ${activeTab === 'status' ? 'active' : ''}`}
            onClick={() => setActiveTab('status')}
          >
            Status
          </button>
          <button
            className={`nav-button ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </nav>

        <main className="dashboard-main">
          {activeTab === 'networks' && <NetworkList />}
          {activeTab === 'status' && <ConnectionStatus status={connectionStatus} />}
          {activeTab === 'settings' && <Settings />}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;

