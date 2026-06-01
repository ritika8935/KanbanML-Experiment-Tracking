"""Cards API Routes — CRUD + move (WIP enforcement) + MLflow webhooks"""
import json
from datetime import datetime
from flask import Blueprint, request, jsonify
from models import db, Card, ColumnTransition, WIPViolation
from wip_limits import check_wip, get_wip_limits, update_wip_limit, COLUMN_ORDER, SWIMLANES
import mlflow_integration as mli

cards_bp = Blueprint('cards', __name__)


def _col_count(column_name):
    return Card.query.filter_by(column_name=column_name).count()


@cards_bp.route('/cards', methods=['GET'])
def get_cards():
    cards = Card.query.order_by(Card.column_name, Card.position).all()
    return jsonify([c.to_dict() for c in cards])


@cards_bp.route('/cards/<int:card_id>', methods=['GET'])
def get_card(card_id):
    card = Card.query.get_or_404(card_id)
    data = card.to_dict()
    if card.mlflow_run_id:
        data['mlflow_live'] = mli.get_run_data(card.mlflow_run_id)
    return jsonify(data)


@cards_bp.route('/cards', methods=['POST'])
def create_card():
    body = request.get_json() or {}
    column = body.get('column_name', 'Backlog')
    swimlane = body.get('swimlane', 'Experiments')
    if swimlane not in SWIMLANES:
        return jsonify({'error': f'Invalid swimlane. Choose from: {SWIMLANES}'}), 400
    if column not in COLUMN_ORDER:
        return jsonify({'error': f'Invalid column. Choose from: {COLUMN_ORDER}'}), 400
    hp = body.get('hyperparameters', {})
    card = Card(
        title=body.get('title', 'Untitled'),
        hypothesis=body.get('hypothesis', ''),
        dataset_version=body.get('dataset_version', ''),
        model_architecture=body.get('model_architecture', ''),
        hyperparameters=json.dumps(hp) if isinstance(hp, dict) else hp,
        evaluation_metric=body.get('evaluation_metric', ''),
        outcome_label=body.get('outcome_label', ''),
        column_name=column,
        swimlane=swimlane,
        priority=body.get('priority', 'medium'),
        tags=body.get('tags', ''),
        position=_col_count(column),
    )
    db.session.add(card)
    db.session.commit()
    db.session.add(ColumnTransition(card_id=card.id, from_column='', to_column=column))
    db.session.commit()
    return jsonify(card.to_dict()), 201


@cards_bp.route('/cards/<int:card_id>', methods=['PUT'])
def update_card(card_id):
    card = Card.query.get_or_404(card_id)
    body = request.get_json() or {}
    for field in ['title', 'hypothesis', 'dataset_version', 'model_architecture',
                  'evaluation_metric', 'outcome_label', 'priority', 'tags']:
        if field in body:
            setattr(card, field, body[field])
    if 'hyperparameters' in body:
        hp = body['hyperparameters']
        card.hyperparameters = json.dumps(hp) if isinstance(hp, dict) else hp
    if 'mlflow_metrics' in body:
        m = body['mlflow_metrics']
        card.mlflow_metrics = json.dumps(m) if isinstance(m, dict) else m
    card.updated_at = datetime.utcnow()
    db.session.commit()
    return jsonify(card.to_dict())


@cards_bp.route('/cards/<int:card_id>/move', methods=['POST'])
def move_card(card_id):
    card = Card.query.get_or_404(card_id)
    body = request.get_json() or {}
    new_column = body.get('column_name')
    if not new_column or new_column not in COLUMN_ORDER:
        return jsonify({'error': f'Invalid column: {new_column}'}), 400
    if new_column == card.column_name:
        return jsonify(card.to_dict())

    current_count = _col_count(new_column)
    wip_result = check_wip(new_column, current_count)
    if not wip_result['allowed']:
        db.session.add(WIPViolation(
            column_name=new_column, card_id=card_id,
            current_wip=current_count, limit=wip_result['limit']
        ))
        db.session.commit()
        return jsonify({
            'error': 'WIP limit reached',
            'column': new_column,
            'current_wip': current_count,
            'limit': wip_result['limit'],
            'wip_violation': True,
        }), 409

    old_column = card.column_name

    # Layer 3 MLflow hooks
    if new_column == 'Running' and not card.mlflow_run_id:
        card.mlflow_run_id = mli.start_run(card.to_dict())
    elif new_column == 'Analysis' and card.mlflow_run_id:
        mli.get_client().set_tag(card.mlflow_run_id, "kanban.stage", "Analysis")
    elif new_column in ('Deployed', 'Rejected', 'Backlogged-Inconclusive') and card.mlflow_run_id:
        outcome = {'Deployed': 'Accepted', 'Rejected': 'Rejected', 'Backlogged-Inconclusive': 'Inconclusive'}.get(new_column, '')
        card.outcome_label = outcome
        mli.end_run(card.mlflow_run_id, outcome=outcome)

    if card.mlflow_run_id:
        run_data = mli.get_run_data(card.mlflow_run_id)
        card.mlflow_params  = json.dumps(run_data.get('params', {}))
        card.mlflow_metrics = json.dumps(run_data.get('metrics', {}))

    card.column_name = new_column
    card.position    = _col_count(new_column)
    card.updated_at  = datetime.utcnow()
    db.session.add(ColumnTransition(card_id=card_id, from_column=old_column, to_column=new_column))
    db.session.commit()
    return jsonify(card.to_dict())


@cards_bp.route('/cards/<int:card_id>', methods=['DELETE'])
def delete_card(card_id):
    card = Card.query.get_or_404(card_id)
    db.session.delete(card)
    db.session.commit()
    return jsonify({'deleted': card_id})


@cards_bp.route('/cards/<int:card_id>/log-metric', methods=['POST'])
def log_metric(card_id):
    card = Card.query.get_or_404(card_id)
    body = request.get_json() or {}
    key, value, step = body.get('key'), body.get('value'), body.get('step', 0)
    if not key or value is None:
        return jsonify({'error': 'key and value required'}), 400
    if card.mlflow_run_id:
        mli.log_metric(card.mlflow_run_id, key, float(value), step=int(step))
        run_data = mli.get_run_data(card.mlflow_run_id)
        card.mlflow_metrics = json.dumps(run_data.get('metrics', {}))
        db.session.commit()
    return jsonify({'logged': True, 'run_id': card.mlflow_run_id})


@cards_bp.route('/wip-limits', methods=['GET'])
def get_wip():
    return jsonify(get_wip_limits())


@cards_bp.route('/wip-limits', methods=['PUT'])
def set_wip():
    body = request.get_json() or {}
    updated, errors = {}, {}
    for col, val in body.items():
        try:
            update_wip_limit(col, int(val))
            updated[col] = int(val)
        except ValueError as e:
            errors[col] = str(e)
    return jsonify({'updated': updated, 'errors': errors})
