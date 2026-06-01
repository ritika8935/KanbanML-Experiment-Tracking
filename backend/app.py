"""
KanbanML Backend — Flask Application Entry Point
"""
import os
from flask import Flask, jsonify
from flask_cors import CORS
from models import db
from routes.cards import cards_bp
from routes.metrics import metrics_bp

def create_app():
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get(
        'DATABASE_URL', 'sqlite:///kanban_ml.db'
    )
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    CORS(app, resources={r"/api/*": {"origins": "*"}})
    db.init_app(app)

    # Register blueprints under /api prefix
    app.register_blueprint(cards_bp,   url_prefix='/api')
    app.register_blueprint(metrics_bp, url_prefix='/api')

    @app.route('/')
    def home():
      return "Kanban ML Backend Running Successfully!"


    @app.route('/api/health')
    def health():
        return jsonify({'status': 'ok'})

    @app.route('/api/columns')
    def columns():
        from wip_limits import COLUMN_ORDER, SWIMLANES, get_wip_limits
        return jsonify({
            'columns': COLUMN_ORDER,
            'swimlanes': SWIMLANES,
            'wip_limits': get_wip_limits(),
        })

    with app.app_context():
        db.create_all()
        _seed_demo_data()

    return app


def _seed_demo_data():
    """Insert a few demo cards so the board is not empty on first run."""
    from models import Card
    if Card.query.count() > 0:
        return
    import json
    demos = [
        dict(title="Baseline LSTM model", hypothesis="LSTM with 2 layers will achieve >85% accuracy on time-series data",
             dataset_version="v1.2", model_architecture="LSTM-2L", evaluation_metric="accuracy > 0.85",
             column_name="Backlog", swimlane="Experiments", priority="high"),
        dict(title="Validate sensor dataset", hypothesis="",
             dataset_version="v1.2", model_architecture="",
             column_name="Data Validation", swimlane="Data Pipeline", priority="medium"),
        dict(title="Transformer attention experiment", hypothesis="Self-attention mechanism will outperform LSTM baseline",
             dataset_version="v1.3", model_architecture="Transformer-Base",
             evaluation_metric="F1 > 0.87", column_name="Experiment Design",
             swimlane="Experiments", priority="high",
             hyperparameters=json.dumps({"learning_rate": "1e-4", "batch_size": "32", "epochs": "50"})),
        dict(title="Retrain with augmented data", hypothesis="Data augmentation reduces overfitting",
             dataset_version="v2.0", model_architecture="CNN-ResNet18",
             evaluation_metric="val_loss < 0.2", column_name="Running",
             swimlane="Experiments", priority="high",
             hyperparameters=json.dumps({"lr": "5e-4", "augmentation": "True", "dropout": "0.3"})),
        dict(title="Setup GPU cluster", hypothesis="",
             column_name="Running", swimlane="Infrastructure", priority="low"),
        dict(title="XGBoost feature importance", hypothesis="Tree model will match DL accuracy with 10x less compute",
             dataset_version="v1.2", model_architecture="XGBoost",
             evaluation_metric="AUC > 0.90", column_name="Analysis",
             swimlane="Experiments", priority="medium"),
        dict(title="Production model v2.1", outcome_label="Accepted",
             column_name="Deployed", swimlane="Experiments", priority="high"),
        dict(title="GAN augmentation experiment", outcome_label="Rejected",
             column_name="Rejected", swimlane="Experiments", priority="low"),
        dict(title="Semi-supervised approach", outcome_label="Inconclusive",
             column_name="Backlogged-Inconclusive", swimlane="Experiments", priority="medium"),
    ]
    for d in demos:
        hp = d.pop('hyperparameters', '{}')
        c = Card(**d, hyperparameters=hp)
        db.session.add(c)
    db.session.commit()


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
