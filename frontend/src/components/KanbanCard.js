import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import './KanbanCard.css';

const PRIO_COLOR = { low: '#9198ad', medium: '#f5a623', high: '#f25c5c' };
const OUTCOME_COLOR = {
  Accepted: '#3ecf8e', Rejected: '#f25c5c', Inconclusive: '#f5a623'
};

export default function KanbanCard({ card, index, onClick }) {
  const hasRun  = !!card.mlflow_run_id;
  const metrics = card.mlflow_metrics || {};
  const metricKeys = Object.keys(metrics).slice(0, 2);

  return (
    <Draggable draggableId={String(card.id)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`kanban-card ${snapshot.isDragging ? 'dragging' : ''}`}
          onClick={() => onClick(card)}
        >
          {/* Priority stripe */}
          <div className="card-stripe" style={{ background: PRIO_COLOR[card.priority] }} />

          <div className="card-inner">
            <div className="card-title">{card.title}</div>

            {card.hypothesis && (
              <div className="card-hypo">{card.hypothesis.slice(0, 80)}{card.hypothesis.length > 80 ? '…' : ''}</div>
            )}

            <div className="card-meta">
              {card.dataset_version && (
                <span className="meta-chip chip-blue">📦 {card.dataset_version}</span>
              )}
              {card.model_architecture && (
                <span className="meta-chip chip-purple">🤖 {card.model_architecture}</span>
              )}
            </div>

            {metricKeys.length > 0 && (
              <div className="card-metrics">
                {metricKeys.map(k => (
                  <span key={k} className="metric-pill">
                    {k}: <strong>{typeof metrics[k] === 'number' ? metrics[k].toFixed(3) : metrics[k]}</strong>
                  </span>
                ))}
              </div>
            )}

            <div className="card-footer">
              <div className="card-tags">
                {card.tags && card.tags.split(',').slice(0, 2).map((t, i) => (
                  <span key={i} className="tag">{t.trim()}</span>
                ))}
              </div>
              <div className="card-icons">
                {hasRun && <span className="mlflow-dot" title={`MLflow: ${card.mlflow_run_id}`}>🔬</span>}
                {card.outcome_label && (
                  <span className="outcome-badge"
                    style={{ background: OUTCOME_COLOR[card.outcome_label] }}>
                    {card.outcome_label}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
