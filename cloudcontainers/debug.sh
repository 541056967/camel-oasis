#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
name=camel-rooms-local
port=${CLOUD_DEBUG_PORT:-18080}
npm run build:cloud
docker build -t camel-rooms:local cloudcontainers/camel-rooms
if docker container inspect "$name" >/dev/null 2>&1; then
  test "$(docker inspect -f '{{index .Config.Labels "camel.debug"}}' "$name")" = local || { echo '同名容器已存在，请先检查'; exit 1; }
  docker rm -f "$name"
fi
docker run -d --name "$name" --label camel.debug=local -p "127.0.0.1:$port:8080" -e NODE_ENV=development -e CLOUD_LOCAL_HTTP=1 camel-rooms:local
curl --retry 10 --retry-all-errors --retry-delay 1 -fsS "http://127.0.0.1:$port/healthz"
