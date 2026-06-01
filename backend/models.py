from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Card(db.Model):
    __tablename__ = 'cards'
    id            = db.Column(db.Integer, primary_key=True)
    title         = db.Column(db.String(200), nullable=False)
    hypothesis    = db.Column(db.Text, default='')
    dataset_version = db.Column(db.String(100), default='')
    model_architecture = db.Column(db.String(200), default='')
    hyperparameters = db.Column(db.Text, default='{}')   # JSON string
    evaluation_metric = db.Column(db.String(200), default='')
    outcome_label = db.Column(db.String(50), default='')
    mlflow_run_id = db.Column(db.String(200), default='')
    mlflow_params  = db.Column(db.Text, default='{}')    # JSON string
    mlflow_metrics = db.Column(db.Text, default='{}')    # JSON string
    column_name   = db.Column(db.String(100), nullable=False, default='Backlog')
    swimlane      = db.Column(db.String(100), nullable=False, default='Experiments')
    position      = db.Column(db.Integer, default=0)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at    = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    priority      = db.Column(db.String(20), default='medium')  # low, medium, high
    tags          = db.Column(db.String(300), default='')

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'title': self.title,
            'hypothesis': self.hypothesis,
            'dataset_version': self.dataset_version,
            'model_architecture': self.model_architecture,
            'hyperparameters': json.loads(self.hyperparameters or '{}'),
            'evaluation_metric': self.evaluation_metric,
            'outcome_label': self.outcome_label,
            'mlflow_run_id': self.mlflow_run_id,
            'mlflow_params': json.loads(self.mlflow_params or '{}'),
            'mlflow_metrics': json.loads(self.mlflow_metrics or '{}'),
            'column_name': self.column_name,
            'swimlane': self.swimlane,
            'position': self.position,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'priority': self.priority,
            'tags': self.tags,
        }


class ColumnTransition(db.Model):
    """Tracks every time a card moves — used for cycle time calculation."""
    __tablename__ = 'column_transitions'
    id          = db.Column(db.Integer, primary_key=True)
    card_id     = db.Column(db.Integer, db.ForeignKey('cards.id'), nullable=False)
    from_column = db.Column(db.String(100), default='')
    to_column   = db.Column(db.String(100), nullable=False)
    timestamp   = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'card_id': self.card_id,
            'from_column': self.from_column,
            'to_column': self.to_column,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
        }


class WIPViolation(db.Model):
    """Logs every WIP limit breach attempt."""
    __tablename__ = 'wip_violations'
    id          = db.Column(db.Integer, primary_key=True)
    column_name = db.Column(db.String(100), nullable=False)
    card_id     = db.Column(db.Integer, nullable=False)
    current_wip = db.Column(db.Integer, default=0)
    limit       = db.Column(db.Integer, default=0)
    timestamp   = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'column_name': self.column_name,
            'card_id': self.card_id,
            'current_wip': self.current_wip,
            'limit': self.limit,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
        }
