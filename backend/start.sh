#!/bin/bash
echo "Installing Python dependencies..."
pip install -r requirements.txt --break-system-packages -q

echo "Starting Flask backend on port 5000..."
python app.py
