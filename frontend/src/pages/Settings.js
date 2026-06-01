import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import './Settings.css';

const EDITABLE_COLS = ['Data Validation', 'Experiment Design', 'Running', 'Analysis'];

export default function Settings({ showToast }) {
  const [wipLimits, setWipLimits] = useState({});
  const [saving,    setSaving]    = useState(false);
  const [localWip,  setLocalWip]  = useState({});

  useEffect(() => {
    api.getWipLimits().then(r => {
      setWipLimits(r.data);
      const editable = {};
      EDITABLE_COLS.forEach(c => { editable[c] = r.data[c] ?? 3; });
      setLocalWip(editable);
    }).catch(() => showToast('Could not load WIP limits', 'error'));
  }, [showToast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {};
      EDITABLE_COLS.forEach(c => { payload[c] = parseInt(localWip[c]) || 3; });
      await api.setWipLimits(payload);
      showToast('WIP limits saved ✓', 'success');
    } catch {
      showToast('Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-section">
        <h2 className="settings-heading"> WIP Limit Configuration</h2>
        <p className="settings-desc">
          Work-in-Progress limits control how many cards can be in each column simultaneously.
          Per the paper's Layer 2 recommendation: <strong>Running=3, Analysis=2, Data Validation=2</strong>.
        </p>
        <div className="wip-grid">
          {EDITABLE_COLS.map(col => (
            <div key={col} className="wip-row">
              <div className="wip-col-name">{col}</div>
              <div className="wip-input-wrap">
                <input
                  type="number" min={1} max={20}
                  value={localWip[col] ?? ''}
                  onChange={e => setLocalWip(w => ({ ...w, [col]: e.target.value }))}
                  style={{ width: 70, textAlign: 'center' }}
                />
              </div>
              <div className="wip-current">
                Current: <strong>{wipLimits[col]}</strong>
              </div>
            </div>
          ))}
        </div>
        <button className="save-btn" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save WIP Limits'}
        </button>
      </div>

      <div className="settings-section">
        <h2 className="settings-heading"> MLflow Connection</h2>
        <p className="settings-desc">
          MLflow tracking server is expected at <code>http://localhost:5001</code>.
          Start it with the command below, then cards moved to <strong>Running</strong> will
          automatically create MLflow runs.
        </p>
        <pre className="code-block">mlflow server --host 0.0.0.0 --port 5001</pre>
        <a href="http://localhost:5001" target="_blank" rel="noreferrer" className="mlflow-open-btn">
          Open MLflow UI ↗
        </a>
      </div>

      <div className="settings-section">
        <h2 className="settings-heading"> Layer Summary</h2>
        <div className="layer-cards">
          {[
            { n:'Layer 1', title:'Adapted Board Structure', color:'var(--accent)', points:[
              '8 ML-specific columns replacing standard Backlog/Done',
              '3 terminal states: Deployed, Rejected, Backlogged-Inconclusive',
              '4 swimlanes separating work types',
              'ML-specific card fields: hypothesis, dataset version, architecture'
            ]},
            { n:'Layer 2', title:'Experiment-Aware WIP Limits', color:'var(--accent2)', points:[
              'Per-column WIP limits instead of global',
              'Analysis column capped at 2 (cognitive bottleneck)',
              'Running column allows 3 parallel experiments',
              'WIP violations logged and shown in Dashboard'
            ]},
            { n:'Layer 3', title:'MLflow Integration', color:'var(--green)', points:[
              'Moving card to Running → auto-starts MLflow run',
              'Run ID written back to card automatically',
              'Parameters synced from card to MLflow',
              'Metrics displayed on card and in Dashboard'
            ]},
          ].map(l => (
            <div key={l.n} className="layer-card" style={{'--layer-color': l.color}}>
              <div className="layer-badge">{l.n}</div>
              <div className="layer-title">{l.title}</div>
              <ul className="layer-points">
                {l.points.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
