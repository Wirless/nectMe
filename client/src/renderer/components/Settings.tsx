import React, { useState, useEffect } from 'react';
import './Settings.css';

const Settings: React.FC = () => {
  const [serverUrl, setServerUrl] = useState('');
  const [serverIP, setServerIP] = useState('');
  const [serverPort, setServerPort] = useState('3001');
  const [useManualIP, setUseManualIP] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    // Update serverUrl when IP or port changes
    if (useManualIP && serverIP) {
      const protocol = serverIP.startsWith('http') ? '' : 'http://';
      const port = serverPort ? `:${serverPort}` : '';
      setServerUrl(`${protocol}${serverIP}${port}`);
    }
  }, [serverIP, serverPort, useManualIP]);

  const loadSettings = async () => {
    try {
      const url = await window.electronAPI.config.getServerUrl();
      const defaultUrl = 'http://localhost:3001';
      const currentUrl = url || defaultUrl;
      setServerUrl(currentUrl);

      // Parse URL to extract IP and port
      try {
        const urlObj = new URL(currentUrl);
        setServerIP(urlObj.hostname);
        setServerPort(urlObj.port || '3001');
        setUseManualIP(urlObj.hostname !== 'localhost');
      } catch (e) {
        // If URL parsing fails, use defaults
        setServerIP('localhost');
        setServerPort('3001');
        setUseManualIP(false);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      // Build final URL
      let finalUrl = serverUrl;
      if (useManualIP) {
        const protocol = serverIP.startsWith('http') ? '' : 'http://';
        const port = serverPort ? `:${serverPort}` : '';
        finalUrl = `${protocol}${serverIP}${port}`;
      }

      // Validate URL
      try {
        new URL(finalUrl);
      } catch (e) {
        setMessage({ type: 'error', text: 'Invalid URL format' });
        setSaving(false);
        return;
      }

      const result = await window.electronAPI.config.setServerUrl(finalUrl);
      if (result.success) {
        setMessage({ type: 'success', text: 'Settings saved successfully!' });
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({ type: 'error', text: 'Failed to save settings' });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'An error occurred' });
    } finally {
      setSaving(false);
    }
  };

  const handleIPModeChange = (manual: boolean) => {
    setUseManualIP(manual);
    if (manual && !serverIP) {
      setServerIP('');
      setServerPort('3001');
    } else if (!manual) {
      setServerIP('localhost');
      setServerPort('3001');
    }
  };

  if (loading) {
    return (
      <div className="settings-loading">
        <div className="loading-spinner"></div>
        <p>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="settings">
      <h2>Settings</h2>

      {message && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <form onSubmit={handleSave} className="settings-form">
        <div className="form-group">
          <label>Connection Mode</label>
          <div className="radio-group">
            <label className="radio-option">
              <input
                type="radio"
                name="ipMode"
                checked={!useManualIP}
                onChange={() => handleIPModeChange(false)}
              />
              <span>Localhost (Development)</span>
            </label>
            <label className="radio-option">
              <input
                type="radio"
                name="ipMode"
                checked={useManualIP}
                onChange={() => handleIPModeChange(true)}
              />
              <span>Manual IP Address</span>
            </label>
          </div>
        </div>

        {useManualIP ? (
          <>
            <div className="form-group">
              <label htmlFor="serverIP">Server IP Address</label>
              <input
                type="text"
                id="serverIP"
                value={serverIP}
                onChange={(e) => setServerIP(e.target.value)}
                placeholder="192.168.1.100 or your-vps-domain.com"
                required={useManualIP}
              />
              <small>Enter your VPS IP address or domain name</small>
            </div>

            <div className="form-group">
              <label htmlFor="serverPort">Server Port</label>
              <input
                type="number"
                id="serverPort"
                value={serverPort}
                onChange={(e) => setServerPort(e.target.value)}
                placeholder="3001"
                min="1"
                max="65535"
                required={useManualIP}
              />
              <small>Default: 3001</small>
            </div>

            <div className="form-group">
              <label htmlFor="serverUrl">Full URL (Preview)</label>
              <input
                type="text"
                id="serverUrl"
                value={serverUrl}
                readOnly
                className="readonly-input"
              />
              <small>This is the complete URL that will be used</small>
            </div>
          </>
        ) : (
          <div className="form-group">
            <label htmlFor="serverUrl">Server URL</label>
            <input
              type="url"
              id="serverUrl"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="http://localhost:3001"
              required
            />
            <small>The URL of your NectMe control plane server</small>
          </div>
        )}

        <button type="submit" className="save-button" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <div className="settings-info">
        <h3>About</h3>
        <p>
          NectMe creates a virtual LAN network for multiplayer games using
          WireGuard. Make sure WireGuard is installed on your system.
        </p>
        <p>
          <strong>Windows:</strong> Download from wireguard.com/install
        </p>
        <p>
          <strong>macOS:</strong> brew install wireguard-tools
        </p>
        <p>
          <strong>Linux:</strong> apt install wireguard (or equivalent)
        </p>
      </div>
    </div>
  );
};

export default Settings;

