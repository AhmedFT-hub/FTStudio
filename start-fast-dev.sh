#!/usr/bin/env bash
#
# Fast local development setup script
# Runs backend in Docker (optimized) and frontend locally (much faster!)
#
# Usage: ./start-fast-dev.sh

set -e

echo "🚀 Starting Fast Local Development Setup"
echo "========================================"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if node_modules exists in frontend
if [ ! -d "superset-frontend/node_modules" ]; then
    echo "⚠️  node_modules not found. Installing dependencies..."
    cd superset-frontend
    npm install
    cd ..
fi

# Start Docker services (backend only, no frontend container)
echo "🐳 Starting Docker backend services..."
docker-compose -f docker-compose-fast.yml up -d db redis superset-init superset superset-worker superset-worker-beat nginx superset-websocket

echo ""
echo "⏳ Waiting for backend to be ready..."
sleep 5

# Check if backend is responding
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if curl -f http://localhost:8088/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    attempt=$((attempt + 1))
    echo "   Waiting... ($attempt/$max_attempts)"
    sleep 2
done

if [ $attempt -eq $max_attempts ]; then
    echo "⚠️  Backend might not be ready yet, but continuing..."
fi

echo ""
echo "🎨 Starting frontend dev server locally..."
echo "   Frontend: http://localhost:9000"
echo "   Backend:  http://localhost:8088"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start frontend dev server
cd superset-frontend
export superset="http://localhost:8088"
npm run dev-server






