# Fast Local Development Setup

This setup runs the **frontend locally** (much faster!) while keeping the **backend in Docker**. This gives you:
- ⚡ **Instant hot-reload** for frontend changes (no Docker rebuild needed)
- 🐳 **Consistent backend** environment in Docker
- 🚀 **Much faster** development workflow

## Quick Start

### Option 1: Use the Fast Dev Script (Recommended)

```bash
./start-fast-dev.sh
```

This will:
1. Start Docker backend services (db, redis, superset, workers)
2. Wait for backend to be ready
3. Start frontend dev server locally on port 9000

Then access Superset at **http://localhost:9000**

### Option 2: Manual Setup

1. **Start Docker backend only:**
   ```bash
   docker-compose -f docker-compose-fast.yml up -d
   ```

2. **Start frontend locally:**
   ```bash
   ./start-dev-server.sh
   ```

3. **Access Superset:**
   - Frontend: http://localhost:9000 (use this!)
   - Backend API: http://localhost:8088

## What's Different?

### Fast Setup (`docker-compose-fast.yml`)
- ✅ Backend services in Docker (db, redis, superset, workers)
- ✅ Frontend runs **locally** (no Docker container)
- ✅ Much faster rebuilds and hot-reload
- ✅ Less Docker resource usage

### Standard Setup (`docker-compose.yml`)
- ✅ Everything in Docker
- ⚠️ Slower rebuilds
- ⚠️ More resource intensive

## Stopping Services

```bash
# Stop Docker services
docker-compose -f docker-compose-fast.yml down

# Frontend dev server stops automatically when you press Ctrl+C
```

## Troubleshooting

### Frontend can't connect to backend
- Make sure Docker backend is running: `docker-compose -f docker-compose-fast.yml ps`
- Check backend health: `curl http://localhost:8088/health`

### Port 9000 already in use
- Stop any existing webpack dev server
- Or change port: `npm run dev-server -- --port=9001`

### Backend not ready
- Wait a bit longer (backend takes ~30 seconds to start)
- Check logs: `docker-compose -f docker-compose-fast.yml logs superset`

## Benefits

- **10x faster** frontend rebuilds (local vs Docker)
- **Instant** hot-reload for React/TypeScript changes
- **Less memory** usage (no frontend Docker container)
- **Better debugging** experience (local Node.js debugging)






