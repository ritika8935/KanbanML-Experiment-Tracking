"""
MLflow Integration Layer (Layer 3)
"""
import os
import json
import mlflow
from mlflow.tracking import MlflowClient

MLFLOW_TRACKING_URI = os.environ.get("MLFLOW_TRACKING_URI", "http://localhost:5001")
MLFLOW_EXPERIMENT_NAME = os.environ.get("MLFLOW_EXPERIMENT_NAME", "KanbanML-Experiments")

mlflow.set_tracking_uri(MLFLOW_TRACKING_URI)
_client = None


def get_client():
    global _client
    if _client is None:
        _client = MlflowClient(tracking_uri=MLFLOW_TRACKING_URI)
    return _client


def _get_or_create_experiment():
    client = get_client()
    exp = client.get_experiment_by_name(MLFLOW_EXPERIMENT_NAME)
    if exp is None:
        return client.create_experiment(MLFLOW_EXPERIMENT_NAME)
    return exp.experiment_id


def start_run(card):
    try:
        exp_id = _get_or_create_experiment()
        client = get_client()
        run = client.create_run(
            experiment_id=exp_id,
            tags={
                "kanban.card_id": str(card.get("id", "")),
                "kanban.title": card.get("title", ""),
                "kanban.swimlane": card.get("swimlane", ""),
            }
        )
        run_id = run.info.run_id
        params = {
            "hypothesis": (card.get("hypothesis") or "")[:250],
            "dataset_version": card.get("dataset_version", ""),
            "model_architecture": card.get("model_architecture", ""),
            "evaluation_metric": card.get("evaluation_metric", ""),
        }
        hp = card.get("hyperparameters", {})
        if isinstance(hp, str):
            try:
                hp = json.loads(hp)
            except Exception:
                hp = {}
        for k, v in hp.items():
            params[f"hp.{k}"] = str(v)
        for k, v in params.items():
            if v:
                client.log_param(run_id, k, v)
        return run_id
    except Exception as e:
        print(f"[MLflow] start_run error: {e}")
        return ""


def end_run(run_id, outcome=""):
    if not run_id:
        return
    try:
        client = get_client()
        if outcome:
            client.set_tag(run_id, "kanban.outcome", outcome)
        client.set_terminated(run_id, status="FINISHED")
    except Exception as e:
        print(f"[MLflow] end_run error: {e}")


def get_run_data(run_id):
    if not run_id:
        return {"params": {}, "metrics": {}, "tags": {}}
    try:
        client = get_client()
        run = client.get_run(run_id)
        return {
            "params": dict(run.data.params),
            "metrics": dict(run.data.metrics),
            "tags": {k: v for k, v in run.data.tags.items() if not k.startswith("mlflow.")},
            "status": run.info.status,
            "artifact_uri": run.info.artifact_uri,
        }
    except Exception as e:
        print(f"[MLflow] get_run_data error: {e}")
        return {"params": {}, "metrics": {}, "tags": {}, "status": "UNKNOWN"}


def log_metric(run_id, key, value, step=0):
    if not run_id:
        return
    try:
        get_client().log_metric(run_id, key, value, step=step)
    except Exception as e:
        print(f"[MLflow] log_metric error: {e}")


def list_runs(limit=50):
    try:
        client = get_client()
        exp_id = _get_or_create_experiment()
        runs = client.search_runs(experiment_ids=[exp_id], max_results=limit, order_by=["start_time DESC"])
        result = []
        for r in runs:
            result.append({
                "run_id": r.info.run_id,
                "status": r.info.status,
                "start_time": r.info.start_time,
                "end_time": r.info.end_time,
                "params": dict(r.data.params),
                "metrics": dict(r.data.metrics),
                "tags": {k: v for k, v in r.data.tags.items() if not k.startswith("mlflow.")},
            })
        return result
    except Exception as e:
        print(f"[MLflow] list_runs error: {e}")
        return []
