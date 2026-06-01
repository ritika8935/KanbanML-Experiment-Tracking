#!/bin/bash
# Start MLflow tracking server on port 5001
echo "Starting MLflow tracking server..."
mlflow server \
  --host 0.0.0.0 \
  --port 5001 \
  --backend-store-uri sqlite:///mlflow.db \
  --default-artifact-root ./mlflow-artifacts
