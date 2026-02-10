#!/bin/bash

# Hugging Face Spaces startup script
echo "🌊 Starting Marine Guard API on Hugging Face Spaces..."

# Set default environment variables if not provided
export MONGODB_URI=${MONGODB_URI:-""}
export JWT_SECRET_KEY=${JWT_SECRET_KEY:-"huggingface-default-secret-change-in-production"}
export ALLOWED_ORIGINS=${ALLOWED_ORIGINS:-"*"}

# Log environment info
echo "📡 Port: ${PORT:-7860}"
echo "🔗 Allowed Origins: $ALLOWED_ORIGINS"

# Start the FastAPI application
exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860} --workers 1