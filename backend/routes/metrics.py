"""Metrics & Analytics API Routes"""
from flask import Blueprint, jsonify
from models import db, Card, ColumnTransition, WIPViolation
from sqlalchemy import func
from datetime import datetime, timedelta
import mlflow_integration as mli

metrics_bp = Blueprint('metrics', __name__)


@metrics_bp.route('/metrics/summary', methods=['GET'])
def summary():
    total_cards = Card.query.count()
    by_column = db.session.query(Card.column_name, func.count(Card.id)).group_by(Card.column_name).all()
    by_outcome = db.session.query(Card.outcome_label, func.count(Card.id)).filter(
        Card.outcome_label != '').group_by(Card.outcome_label).all()
    violations_total = WIPViolation.query.count()
    violations_week  = WIPViolation.query.filter(
        WIPViolation.timestamp >= datetime.utcnow() - timedelta(days=7)).count()
    return jsonify({
        'total_cards': total_cards,
        'by_column': {col: cnt for col, cnt in by_column},
        'by_outcome': {out: cnt for out, cnt in by_outcome},
        'wip_violations_total': violations_total,
        'wip_violations_this_week': violations_week,
    })


@metrics_bp.route('/metrics/cycle-time', methods=['GET'])
def cycle_time():
    """Average time (hours) cards spend in each column."""
    transitions = ColumnTransition.query.order_by(
        ColumnTransition.card_id, ColumnTransition.timestamp).all()

    dwell = {}  # column -> list of hours
    prev = {}   # card_id -> (column, timestamp)

    for t in transitions:
        if t.card_id in prev:
            prev_col, prev_ts = prev[t.card_id]
            hours = (t.timestamp - prev_ts).total_seconds() / 3600
            dwell.setdefault(prev_col, []).append(hours)
        prev[t.card_id] = (t.to_column, t.timestamp)

    result = {}
    for col, vals in dwell.items():
        if vals:
            result[col] = {
                'avg_hours': round(sum(vals) / len(vals), 2),
                'min_hours': round(min(vals), 2),
                'max_hours': round(max(vals), 2),
                'sample_count': len(vals),
            }
    return jsonify(result)


@metrics_bp.route('/metrics/throughput', methods=['GET'])
def throughput():
    """Experiments reaching a terminal state per 2-week window."""
    terminal = ['Deployed', 'Rejected', 'Backlogged-Inconclusive']
    now = datetime.utcnow()
    windows = []
    for i in range(4):
        start = now - timedelta(weeks=2 * (i + 1))
        end   = now - timedelta(weeks=2 * i)
        count = Card.query.filter(
            Card.column_name.in_(terminal),
            Card.updated_at >= start,
            Card.updated_at < end,
        ).count()
        windows.append({
            'period': f'{start.strftime("%b %d")} - {end.strftime("%b %d")}',
            'completed': count,
        })
    return jsonify(list(reversed(windows)))


@metrics_bp.route('/metrics/wip-violations', methods=['GET'])
def wip_violations():
    violations = WIPViolation.query.order_by(WIPViolation.timestamp.desc()).limit(50).all()
    return jsonify([v.to_dict() for v in violations])


@metrics_bp.route('/metrics/mlflow-runs', methods=['GET'])
def mlflow_runs():
    runs = mli.list_runs(limit=30)
    return jsonify(runs)


@metrics_bp.route('/metrics/reproducibility', methods=['GET'])
def reproducibility():
    """% of experiment cards that have an mlflow_run_id (can be re-executed)."""
    total_exp = Card.query.filter_by(swimlane='Experiments').count()
    with_run   = Card.query.filter(
        Card.swimlane == 'Experiments',
        Card.mlflow_run_id != '',
        Card.mlflow_run_id.isnot(None)
    ).count()
    rate = round((with_run / total_exp * 100) if total_exp else 0, 1)
    return jsonify({
        'total_experiments': total_exp,
        'with_mlflow_run': with_run,
        'reproducibility_rate_percent': rate,
    })
