#!/bin/bash
#
# Licensed to the Apache Software Foundation (ASF) under one
# or more contributor license agreements.  See the NOTICE file
# distributed with this work for additional information
# regarding copyright ownership.  The ASF licenses this file
# to you under the Apache License, Version 2.0 (the
# "License"); you may not use this file except in compliance
# with the License.  You may obtain a copy of the License at
#
#   http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing,
# software distributed under the License is distributed on an
# "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
# KIND, either express or implied.  See the License for the
# specific language governing permissions and limitations
# under the License.
#

set -e

echo "🧹 Cleaning up Docker containers and volumes..."
docker-compose down -v 2>/dev/null || true

echo "🛑 Stopping all Docker containers..."
docker ps -aq | xargs -r docker stop 2>/dev/null || true
docker ps -aq | xargs -r docker rm 2>/dev/null || true

echo "🔌 Freeing ports (8088, 9000, 8080, 80, 5432, 6379)..."
lsof -ti:8088,9000,8080,80,5432,6379 | xargs -r kill -9 2>/dev/null || true

echo "🗑️  Cleaning Docker build cache..."
docker builder prune -f || true

echo "🏗️  Rebuilding all containers from scratch..."
docker-compose build --no-cache --pull

echo "🚀 Starting all services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 10

echo "📊 Container status:"
docker-compose ps

echo ""
echo "✅ Clean rebuild complete!"
echo "📝 Check logs with: docker-compose logs -f"
echo "🌐 Backend: http://localhost:8088"
echo "🎨 Frontend dev server: http://localhost:9000"






