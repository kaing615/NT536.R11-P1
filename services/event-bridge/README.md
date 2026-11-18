# Orion event-bridge (Giai đoạn 4B — bước 2)

Asterisk AMI `UserEvent EscapeEvent` → WebSocket `/ws/events` (lọc theo `player`).

```text
Dialplan UserEvent → AMI (127/docker) → event-bridge → WSS /ws/events → browser
```

## Chạy local

```bash
# Từ root repo — .env cần AMI_SECRET + BRIDGE_TOKEN
export $(grep -E '^(AMI_SECRET|BRIDGE_TOKEN)=' .env | xargs)
cd services/event-bridge
npm install
AMI_HOST=127.0.0.1 ALLOW_SIM=1 \
  AMI_SECRET=$AMI_SECRET BRIDGE_TOKEN=$BRIDGE_TOKEN \
  npm start
```

Trong Docker Compose (cùng `orion-net`): service `event-bridge`, `AMI_HOST=asterisk`.

## WebSocket hello

```json
{"hello":{"player":"sv07","token":"<BRIDGE_TOKEN>"}}
```

Server trả `{ok,player,resumed}` rồi đẩy sự kiện JSON:

```json
{"v":1,"t":"SCENE_ENTER","player":"sv07","ext":"101","ts":1731234567890}
```

Chỉ các trường tối thiểu theo loại. **Không** có mã nhập / digit.

## Sim (không Asterisk)

```bash
ALLOW_SIM=1 npm start &
npm run sim -- --player sv01 --script win|alarm|police|locked
```

## Test

```bash
AMI_SECRET=x BRIDGE_TOKEN=test-bridge-token npm test
```

## Reverse proxy (cùng origin HTTPS với website)

Caddy:

```caddy
handle /ws/events* {
  reverse_proxy event-bridge:8788
}
handle /api/bridge/* {
  uri strip_prefix /api/bridge
  reverse_proxy event-bridge:8788
}
```

nginx:

```nginx
location /ws/events {
  proxy_pass http://event-bridge:8788/ws/events;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
}
```

## Health

`GET /healthz` → `{ ok, ami, clients, sim }` — 503 nếu AMI chưa nối.

## Sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `ami: false` | Kiểm tra `AMI_SECRET`, permit manager, DNS `asterisk` |
| TCP timeout tới `asterisk:5038` (cùng compose) | Host iptables-legacy thiếu rule bridge — `sudo ./scripts/docker-fix-bridge-forward.sh` rồi restart bridge |
| WS đóng ngay | Sai `BRIDGE_TOKEN` / player ngoài sv01–20 / Origin |
| Không có sự kiện | `Events: user` khi Login; bắt UserEvent bằng `ami-watch-userevent.sh` |
