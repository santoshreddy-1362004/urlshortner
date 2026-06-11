import { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function App() {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch stats periodically when a URL is created
  useEffect(() => {
    if (!result?.shortUrl) return;

    const shortId = result.shortUrl.split('/').pop();
    const interval = setInterval(async () => {
      try {
        const response = await axios.get(`${API_URL}/stats/${shortId}`);
        setResult(prev => ({
          ...prev,
          clicks: response.data.clicks
        }));
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      }
    }, 2000); // Poll every 2 seconds

    return () => clearInterval(interval);
  }, [result?.shortUrl]);

  const handleShorten = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/shorten`, { 
        originalUrl, 
        customAlias: customAlias.trim() || undefined 
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🔗 Pro URL Shortener</h1>
      <form onSubmit={handleShorten} className="form">
        <input 
          type="url" 
          placeholder="Paste your long URL here..." 
          value={originalUrl}
          onChange={(e) => setOriginalUrl(e.target.value)}
          required
        />
        <input 
          type="text" 
          placeholder="Custom alias (optional, e.g., my-link)" 
          value={customAlias}
          onChange={(e) => setCustomAlias(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Shortening...' : 'Shorten URL'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      
      {result && (
        <div className="result">
          <p><strong>Your shortened URL:</strong></p>
          <a href={result.shortUrl} target="_blank" rel="noopener noreferrer" className="link">
            {result.shortUrl}
          </a>
          <p className="analytics">📊 Total Clicks: {result.clicks}</p>
          
          <div className="qr-section">
            <p>Scan to open:</p>
            {/* Zero-backend-work QR Code generation */}
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(result.shortUrl)}`} 
              alt="QR Code" 
              className="qr-code"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;