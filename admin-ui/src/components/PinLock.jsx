import React, { useState } from 'react';
import { Lock, Delete, ArrowLeft } from 'lucide-react';
import { api } from '../api.js';

export default function PinLock({ onSuccess }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submitPin(currentPin = pin) {
    if (!currentPin || currentPin.length < 4 || loading) return;
    setLoading(true);
    setError('');
    try {
      await api.login(currentPin);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Incorrect PIN');
      setPin('');
    } finally {
      setLoading(false);
    }
  }

  function handleDigit(d) {
    if (pin.length >= 8 || loading) return;
    setPin((prev) => prev + d);
    setError('');
  }

  function handleBackspace() {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  }

  function handleClear() {
    setPin('');
    setError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    submitPin(pin);
  }

  return (
    <div className="pin-screen">
      <div className="pin-card">
        <div className="pin-shield">
          <Lock size={24} />
        </div>
        <h1 className="pin-title">Admin Access</h1>
        <p className="pin-subtitle">Enter your security PIN to manage SmartStore Reviews.</p>

        <div className="pin-dots" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => (
            <span key={idx} className={`pin-dot ${pin.length > idx ? 'filled' : ''}`} />
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <input
            className="pin-direct-input"
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={8}
            value={pin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 8);
              setPin(cleaned);
              setError('');
            }}
            placeholder="••••"
            aria-label="Admin PIN"
          />

          {error && <div className="pin-error">{error}</div>}

          <div className="pin-keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                className="pin-key"
                onClick={() => handleDigit(digit)}
              >
                {digit}
              </button>
            ))}
            <button type="button" className="pin-key muted" onClick={handleClear}>
              Clear
            </button>
            <button type="button" className="pin-key" onClick={() => handleDigit('0')}>
              0
            </button>
            <button type="button" className="pin-key muted" onClick={handleBackspace} aria-label="Backspace">
              <Delete size={18} style={{ verticalAlign: 'middle' }} />
            </button>
          </div>

          <button className="pin-unlock-btn" type="submit" disabled={pin.length < 4 || loading}>
            {loading ? 'Verifying...' : 'Unlock Dashboard'}
          </button>
        </form>

        <a className="pin-back-link" href="/">
          <ArrowLeft size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          Return to blog
        </a>
      </div>
    </div>
  );
}
