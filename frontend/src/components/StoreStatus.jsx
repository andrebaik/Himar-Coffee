import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStoreStatus } from '../lib/hours.js';

export default function StoreStatus() {
  const [status, setStatus] = useState(getStoreStatus);

  useEffect(() => {
    const interval = window.setInterval(() => setStatus(getStoreStatus()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <Link to="/kunjungi" className={`craft-store-status ${status.isOpen ? 'is-open' : ''}`}>
      <span className="craft-store-status-dot" aria-hidden="true" />
      <span>
        <span className="craft-store-status-title">{status.title}</span>
        <span className="craft-store-status-note">{status.note}</span>
      </span>
    </Link>
  );
}
