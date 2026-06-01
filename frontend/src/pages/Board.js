import React, { useState, useEffect, useCallback } from 'react';
import { DragDropContext } from '@hello-pangea/dnd';
import Column from '../components/Column';
import CardModal from '../components/CardModal';
import { api } from '../utils/api';
import './Board.css';

const SWIMLANES = ['Experiments', 'Data Pipeline', 'Infrastructure', 'Production Incidents'];

export default function Board({ showToast }) {
  const [cards,     setCards]     = useState([]);
  const [columns,   setColumns]   = useState([]);
  const [wipLimits, setWipLimits] = useState({});
  const [modal,     setModal]     = useState(null);  // null | 'new' | card object
  const [activeLane, setActiveLane] = useState(null); // filter by swimlane

  const load = useCallback(async () => {
    try {
      const [cRes, colRes] = await Promise.all([api.getCards(), api.getColumns()]);
      setCards(cRes.data);
      setColumns(colRes.data.columns);
      setWipLimits(colRes.data.wip_limits);
    } catch {
      showToast('Could not load board — is the backend running?', 'error');
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  // Auto-refresh every 15s to pick up MLflow metric updates
  useEffect(() => {
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    const cardId    = parseInt(draggableId);
    const newColumn = destination.droppableId;

    // Optimistic update
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, column_name: newColumn } : c));

    try {
      const res = await api.moveCard(cardId, newColumn);
      setCards(prev => prev.map(c => c.id === cardId ? res.data : c));
      if (newColumn === 'Running') showToast(' MLflow run started automatically!', 'success');
      if (['Deployed', 'Rejected', 'Backlogged-Inconclusive'].includes(newColumn))
        showToast(`Card marked as ${res.data.outcome_label}`, 'info');
    } catch (err) {
      if (err.response?.data?.wip_violation) {
        const { column, current_wip, limit } = err.response.data;
        showToast(`⚠ WIP limit: ${column} is at ${current_wip}/${limit}`, 'warning');
        // Revert
        setCards(prev => prev.map(c => c.id === cardId ? { ...c, column_name: source.droppableId } : c));
      } else {
        showToast('Move failed: ' + (err.response?.data?.error || err.message), 'error');
        setCards(prev => prev.map(c => c.id === cardId ? { ...c, column_name: source.droppableId } : c));
      }
    }
  };

  const handleModalSave = (savedCard) => {
    setCards(prev => {
      const exists = prev.find(c => c.id === savedCard.id);
      if (exists) return prev.map(c => c.id === savedCard.id ? savedCard : c);
      return [...prev, savedCard];
    });
    setModal(null);
  };

  const handleDelete = async (cardId) => {
    if (!window.confirm('Delete this card?')) return;
    try {
      await api.deleteCard(cardId);
      setCards(prev => prev.filter(c => c.id !== cardId));
      setModal(null);
      showToast('Card deleted', 'info');
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  const displayedCards = activeLane
    ? cards.filter(c => c.swimlane === activeLane)
    : cards;

  const getColCards = (col) => displayedCards.filter(c => c.column_name === col);

  return (
    <div className="board-page">
      <div className="board-toolbar">
        <div className="lane-filters">
          <button
            className={`lane-btn ${!activeLane ? 'active' : ''}`}
            onClick={() => setActiveLane(null)}>All Swimlanes</button>
          {SWIMLANES.map(s => (
            <button key={s}
              className={`lane-btn ${activeLane === s ? 'active' : ''}`}
              onClick={() => setActiveLane(activeLane === s ? null : s)}>
              {s}
            </button>
          ))}
        </div>
        <button className="add-card-btn" onClick={() => setModal({ column_name: 'Backlog', swimlane: activeLane || 'Experiments' })}>
          + New Card
        </button>
      </div>

      <div className="board-scroll">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="board-columns">
            {columns.map(col => (
              <Column
                key={col}
                column={col}
                cards={getColCards(col)}
                wipLimit={wipLimits[col] || 999}
                onCardClick={(card) => setModal(card)}
              />
            ))}
          </div>
        </DragDropContext>
      </div>

      {modal && (
        <CardModal
          card={modal}
          columns={columns}
          onClose={() => setModal(null)}
          onSave={handleModalSave}
          showToast={showToast}
          onDelete={modal.id ? () => handleDelete(modal.id) : null}
        />
      )}
    </div>
  );
}
