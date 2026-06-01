import React, { useState } from 'react';
import { api } from '../utils/api';
import './CardModal.css';

const PRIORITIES = ['low', 'medium', 'high'];
const SWIMLANES  = ['Experiments', 'Data Pipeline', 'Infrastructure', 'Production Incidents'];

export default function CardModal({ card, columns, onClose, onSave, showToast }) {
  const isNew = !card.id;
  const [form, setForm] = useState({
    title: card.title || '',
    hypothesis: card.hypothesis || '',
    dataset_version: card.dataset_version || '',
    model_architecture: card.model_architecture || '',
    evaluation_metric: card.evaluation_metric || '',
    priority: card.priority || 'medium',
    swimlane: card.swimlane || 'Experiments',
    column_name: card.column_name || 'Backlog',
    tags: card.tags || '',
    hyperparameters: JSON.stringify(card.hyperparameters || {}, null, 2),
  });
  const [metricKey,   setMetricKey]   = useState('');
  const [metricValue, setMetricValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('details');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.title.trim()) { showToast('Title is required', 'error'); return; }
    setSaving(true);
    try {
      let hp = {};
      try { hp = JSON.parse(form.hyperparameters); } catch { hp = {}; }
      const payload = { ...form, hyperparameters: hp };
      let res;
      if (isNew) {
        res = await api.createCard(payload);
      } else {
        res = await api.updateCard(card.id, payload);
      }
      showToast(isNew ? 'Card created!' : 'Card updated!', 'success');
      onSave(res.data);
    } catch (e) {
      showToast('Save failed: ' + (e.response?.data?.error || e.message), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogMetric = async () => {
    if (!metricKey || !metricValue) return;
    try {
      await api.logMetric(card.id, metricKey, parseFloat(metricValue), 0);
      showToast(`Metric "${metricKey}" logged to MLflow ✓`, 'success');
      setMetricKey(''); setMetricValue('');
    } catch (e) {
      showToast('Metric log failed', 'error');
    }
  };

  const live = card.mlflow_live || {};
  const prioColor = { low: '#9198ad', medium: '#f5a623', high: '#f25c5c' };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="modal-badge" style={{ background: prioColor[form.priority] }}>
              {form.priority}
            </span>
            <span className="modal-title-label">{isNew ? 'New Card' : `Card #${card.id}`}</span>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-tabs">
          {['details', 'experiment', 'mlflow'].map(t => (
            <button key={t} className={`modal-tab ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
          ))}
        </div>

        <div className="modal-body">
          {tab === 'details' && (
            <>
              <label>Title *</label>
              <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Card title..." />

              <div className="row2">
                <div>
                  <label>Swimlane</label>
                  <select value={form.swimlane} onChange={e => set('swimlane', e.target.value)}>
                    {SWIMLANES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label>Column</label>
                  <select value={form.column_name} onChange={e => set('column_name', e.target.value)}>
                    {columns.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="row2">
                <div>
                  <label>Priority</label>
                  <select value={form.priority} onChange={e => set('priority', e.target.value)}>
                    {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label>Tags</label>
                  <input value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="tag1, tag2" />
                </div>
              </div>
            </>
          )}

          {tab === 'experiment' && (
            <>
              <label>Hypothesis</label>
              <textarea rows={3} value={form.hypothesis}
                onChange={e => set('hypothesis', e.target.value)}
                placeholder="What are we testing and why?" />

              <label>Dataset Version</label>
              <input value={form.dataset_version}
                onChange={e => set('dataset_version', e.target.value)} placeholder="e.g. v1.3" />

              <label>Model Architecture</label>
              <input value={form.model_architecture}
                onChange={e => set('model_architecture', e.target.value)} placeholder="e.g. LSTM-2L, Transformer-Base" />

              <label>Evaluation Metric / Success Threshold</label>
              <input value={form.evaluation_metric}
                onChange={e => set('evaluation_metric', e.target.value)} placeholder="e.g. accuracy > 0.90" />

              <label>Hyperparameters (JSON)</label>
              <textarea rows={4} style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                value={form.hyperparameters}
                onChange={e => set('hyperparameters', e.target.value)}
                placeholder='{"learning_rate": "1e-4", "batch_size": "32"}' />
            </>
          )}

          {tab === 'mlflow' && (
            <div className="mlflow-tab">
              {card.mlflow_run_id ? (
                <>
                  <div className="run-id-box">
                    <span className="run-label">MLflow Run ID</span>
                    <code>{card.mlflow_run_id}</code>
                  </div>
                  {live.status && (
                    <div className="run-status">Status: <strong>{live.status}</strong></div>
                  )}
                  {live.params && Object.keys(live.params).length > 0 && (
                    <>
                      <div className="section-label">Params</div>
                      <div className="kv-grid">
                        {Object.entries(live.params).map(([k, v]) => (
                          <div key={k} className="kv-row"><span>{k}</span><code>{v}</code></div>
                        ))}
                      </div>
                    </>
                  )}
                  {live.metrics && Object.keys(live.metrics).length > 0 && (
                    <>
                      <div className="section-label">Metrics</div>
                      <div className="kv-grid">
                        {Object.entries(live.metrics).map(([k, v]) => (
                          <div key={k} className="kv-row"><span>{k}</span><code style={{color:'var(--green)'}}>{typeof v === 'number' ? v.toFixed(4) : v}</code></div>
                        ))}
                      </div>
                    </>
                  )}
                  {card.column_name === 'Running' && (
                    <div className="log-metric">
                      <div className="section-label">Log a Metric</div>
                      <div className="row2">
                        <input placeholder="metric name" value={metricKey} onChange={e => setMetricKey(e.target.value)} />
                        <input placeholder="value" type="number" value={metricValue} onChange={e => setMetricValue(e.target.value)} />
                      </div>
                      <button className="btn btn-accent" style={{marginTop:8}} onClick={handleLogMetric}>
                        Log to MLflow
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="mlflow-empty">
                  <p>No MLflow run yet.</p>
                  <p style={{color:'var(--text2)', fontSize:12}}>
                    Move this card to <strong>Running</strong> to automatically start an MLflow run.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : (isNew ? 'Create Card' : 'Save Changes')}
          </button>
        </div>
      </div>
    </div>
  );
}
