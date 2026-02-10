#!/bin/bash

# Frontend-Backend Connection Test Script

echo "🌊 Testing Marine Pollution Detection System Connection..."
echo ""

# Test backend health
echo "1. Testing Backend Health..."
backend_url="https://marine-pollution-detection.onrender.com"
backend_health=$(curl -s "${backend_url}/health" | grep -o '"status":"ok"' || echo "failed")

if [ "$backend_health" = '"status":"ok"' ]; then
    echo "✅ Backend is healthy at ${backend_url}"
else
    echo "❌ Backend health check failed"
fi

# Test ML model status
echo ""
echo "2. Testing ML Model Status..."
model_status=$(curl -s "${backend_url}/api/incidents/model-info" | grep -o '"model_available":true' || echo "failed")

if [ "$model_status" = '"model_available":true' ]; then
    echo "✅ ML models are active"
else
    echo "❌ ML models not available"
fi

# Test classification endpoint
echo ""
echo "3. Testing Classification Endpoint..."
classification_test=$(curl -s -X POST "${backend_url}/api/incidents/test-classify" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "description=Oil spill test&name=Test Incident" | grep -o '"threat":' || echo "failed")

if [ "$classification_test" = '"threat":' ]; then
    echo "✅ Classification endpoint working"
else
    echo "❌ Classification endpoint failed"
fi

echo ""
echo "🎯 Frontend Configuration:"
echo "Frontend should use: VITE_API_BASE_URL=${backend_url}/api"
echo ""
echo "📝 Environment Variables Summary:"
echo "Backend .env: ALLOWED_ORIGINS should include your frontend URL"
echo "Frontend .env: VITE_API_BASE_URL=${backend_url}/api"
echo ""
echo "🚀 Ready to deploy frontend with backend connection!"