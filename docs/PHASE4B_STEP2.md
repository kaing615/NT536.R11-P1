# Giai đoạn 4B — Bước 2: event-bridge

## Cây file

```text
services/event-bridge/
  package.json              # ws@8.18.0 pin; Node ≥20
  Dockerfile                # node:20.18.1-bookworm-slim
  README.md
  src/
    index.js                # HTTP /healthz + /sim/inject + WSS
    config.js
    log.js                  # JSON log, redact token
    ami-parser.js           # khối Key: Value, cắt TCP
    ami-client.js           # Login Events: user, backoff+jitter
    normalize.js            # EscapeEvent → JSON tối thiểu; chặn Code/…
    buffer.js               # 20 evt / 60s; resume SCENE_ENTER
    ws-hub.js               # hello, Origin, rate, idle
  scripts/sim.mjs
  test/
    ami-parser.test.js
    normalize.test.js
    ws-routing.test.js
docker-compose.yml          # + service event-bridge
.env.example                # + BRIDGE_TOKEN, ALLOW_SIM
docs/PHASE4B_STEP2.md
```

## AMI `Events` header

Đã xác minh trên Asterisk 20 (bước 1): `Events: user` sau Login nhận `Event: UserEvent`.  
Không dùng thư viện AMI cũ; parser tự viết trên `net.Socket`.

## Kiểm tra

```bash
cd services/event-bridge && npm install && npm test

# Compose
docker compose up -d --build event-bridge
curl -s http://127.0.0.1:8788/healthz

# Sim
docker compose exec -T event-bridge node scripts/sim.mjs --player sv01 --script locked
# (ALLOW_SIM=1 trên service)
```

## Kết quả mong đợi

- `npm test` all pass
- `/healthz` → `ami: true` khi Asterisk healthy + secret đúng
- Sim `locked` → client WS (nếu đã hello sv01) nhận SCENE_ENTER variant locked
- Live: `channel originate Local/force-wrong-sv01@test application Wait 2` → WS `sv01` nhận `DOOR_WRONG`

## Sự cố Cloud Agent: AMI timeout dù cùng `orion-net`

Nếu `event-bridge` → `asterisk:5038` timeout, ping/TCP container↔container fail, nhưng `127.0.0.1:5038` trong Asterisk OK: thường do **iptables-legacy FORWARD DROP** thiếu rule cho bridge `br-*` (nft đã có, legacy chưa).

```bash
sudo ./scripts/docker-fix-bridge-forward.sh
docker compose restart event-bridge
curl -s http://127.0.0.1:8788/healthz   # ami: true
```
