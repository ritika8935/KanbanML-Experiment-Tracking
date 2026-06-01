import React from 'react';
import { Droppable } from '@hello-pangea/dnd';
import KanbanCard from './KanbanCard';
import './Column.css';

const COL_ICON = {
  'Backlog': '📋',
  'Data Validation': '🗄️',
  'Experiment Design': '',
  'Running': '',
  'Analysis': '',
  'Deployed': '',
  'Rejected': '❌',
  'Backlogged-Inconclusive': '',
};

const COL_COLOR = {
  'Deployed': '#3ecf8e',
  'Rejected': '#f25c5c',
  'Backlogged-Inconclusive': '#f5a623',
  'Running': '#4f8ef7',
  'Analysis': '#7c5cfc',
};

export default function Column({ column, cards, wipLimit, onCardClick }) {
  const count    = cards.length;
  const atLimit  = wipLimit < 999 && count >= wipLimit;
  const nearLimit= wipLimit < 999 && count >= wipLimit - 1 && !atLimit;
  const icon = COL_ICON[column] || '';
  const accentColor = COL_COLOR[column] || '#2a2f3d';

  return (
    <div className={`column ${atLimit ? 'col-at-limit' : ''}`}
         style={{ '--col-accent': accentColor }}>
      <div className="col-header">
        <div className="col-title">
          <span className="col-icon">{icon}</span>
          <span className="col-name">{column}</span>
        </div>
        <div className={`wip-badge ${atLimit ? 'wip-red' : nearLimit ? 'wip-orange' : ''}`}>
          {count}{wipLimit < 999 ? `/${wipLimit}` : ''}
        </div>
      </div>
      {atLimit && (
        <div className="wip-warning">⚠ WIP limit reached</div>
      )}

      <Droppable droppableId={column}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`col-body ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
          >
            {cards.map((card, idx) => (
              <KanbanCard key={card.id} card={card} index={idx} onClick={onCardClick} />
            ))}
            {provided.placeholder}
            {cards.length === 0 && (
              <div className="col-empty">Drop cards here</div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}
