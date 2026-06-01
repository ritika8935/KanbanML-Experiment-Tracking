# KanbanML — AI/ML Project Board

A complete 3-layer Kanban system for AI/ML project management, implementing the framework from:
**"Evolving Kanban for AI/ML Projects: Managing Experimentation and Iterative Improvements"**

---

## Project Structure

```
kanban-ml/
├── backend/               ← Flask API (Python)
│   ├── app.py             ← Entry point
│   ├── models.py          ← SQLAlchemy DB models
│   ├── wip_limits.py      ← Layer 2: WIP limit logic
│   ├── mlflow_integration.py  ← Layer 3: MLflow hooks
│   ├── routes/
│   │   ├── cards.py       ← Card CRUD + move + webhooks
│   │   └── metrics.py     ← Analytics endpoints
│   └── requirements.txt
├── frontend/              ← React UI
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Board.js       ← Kanban board with DnD
│   │   │   ├── Dashboard.js   ← Charts & metrics
│   │   │   └── Settings.js    ← WIP config + layer info
│   │   ├── components/
│   │   │   ├── Column.js      ← Board column
│   │   │   ├── KanbanCard.js  ← Draggable card
│   │   │   └── CardModal.js   ← Card detail / edit modal
│   │   └── utils/api.js       ← Axios API calls
│   └── package.json
└── mlflow_server/
    └── start_mlflow.sh    ← MLflow startup script
```

---

## How to Run (3 terminals)

### Terminal 1 — MLflow Server
```bash
cd mlflow_server
pip install mlflow --break-system-packages
bash start_mlflow.sh
# Opens at http://localhost:5001
```

### Terminal 2 — Flask Backend
```bash
cd backend
bash start.sh
# API at http://localhost:5000
```

### Terminal 3 — React Frontend
```bash
cd frontend
bash start.sh
# App at http://localhost:3000
```

---

## The 3 Layers

### Layer 1 — Adapted Board Structure
- **8 ML-specific columns**: Backlog → Data Validation → Experiment Design → Running → Analysis → Deployed / Rejected / Backlogged-Inconclusive
- **4 swimlanes**: Experiments, Data Pipeline, Infrastructure, Production Incidents
- **ML card fields**: hypothesis, dataset version, model architecture, hyperparameters (JSON), evaluation metric

### Layer 2 — Experiment-Aware WIP Limits
- Per-column WIP limits enforced at the API level
- Default: Running=3, Analysis=2, Data Validation=2
- WIP violations blocked with HTTP 409 + logged to DB
- Adjustable from the Settings page

### Layer 3 — MLflow Integration
- Moving a card to **Running** → automatically starts an MLflow run
- Run ID written back to the card
- Parameters synced from card fields to MLflow
- Moving to **Analysis** → tags the run
- Moving to **Deployed/Rejected/Inconclusive** → ends the run with outcome tag
- Metrics logged via card modal, displayed live on card

---

## Key API Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET    | /api/cards | List all cards |
| POST   | /api/cards | Create card |
| PUT    | /api/cards/:id | Update card |
| DELETE | /api/cards/:id | Delete card |
| POST   | /api/cards/:id/move | Move card (WIP enforced + MLflow) |
| POST   | /api/cards/:id/log-metric | Log metric to MLflow run |
| GET    | /api/wip-limits | Get current WIP limits |
| PUT    | /api/wip-limits | Update WIP limits |
| GET    | /api/metrics/summary | Board summary stats |
| GET    | /api/metrics/cycle-time | Avg time per column |
| GET    | /api/metrics/throughput | Experiments completed per 2 weeks |
| GET    | /api/metrics/reproducibility | % experiments with MLflow runs |
| GET    | /api/metrics/mlflow-runs | Recent MLflow runs |
| GET    | /api/metrics/wip-violations | WIP violation log |

---

## Tech Stack
- **Backend**: Python 3.10+, Flask 3, SQLAlchemy, MLflow 2.9
- **Frontend**: React 18, @hello-pangea/dnd (drag & drop), Recharts, Axios
- **Database**: SQLite (file: backend/kanban_ml.db)
- **Experiment Tracking**: MLflow (SQLite backend)
