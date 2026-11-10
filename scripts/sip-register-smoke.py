#!/usr/bin/env python3
"""Smoke đăng ký SIP UDP (Digest) tới Asterisk PJSIP — không cần softphone GUI."""
from __future__ import annotations

import hashlib
import os
import random
import socket
import sys
import time
from pathlib import Path


def md5(*parts: str) -> str:
    return hashlib.md5(":".join(parts).encode()).hexdigest()


def parse_challenge(header_value: str) -> dict[str, str]:
    """header_value ví dụ: Digest realm="asterisk", nonce="...", qop="auth"."""
    body = header_value.strip()
    if body.lower().startswith("digest"):
        body = body[6:].strip()
    out: dict[str, str] = {}
    for part in body.split(","):
        part = part.strip()
        if "=" not in part:
            continue
        k, v = part.split("=", 1)
        out[k.strip().lower()] = v.strip().strip('"')
    return out


def build_register(
    user: str,
    password: str,
    server: str,
    port: int,
    branch: str,
    call_id: str,
    from_tag: str,
    cseq: int,
    local_ip: str,
    local_port: int,
    auth: dict[str, str] | None = None,
) -> bytes:
    request_uri = f"sip:{server}:{port}"
    contact = f"<sip:{user}@{local_ip}:{local_port}>"
    lines = [
        f"REGISTER {request_uri} SIP/2.0",
        f"Via: SIP/2.0/UDP {local_ip}:{local_port};branch={branch};rport",
        "Max-Forwards: 70",
        f"From: <sip:{user}@{server}>;tag={from_tag}",
        f"To: <sip:{user}@{server}>",
        f"Call-ID: {call_id}",
        f"CSeq: {cseq} REGISTER",
        f"Contact: {contact}",
        "Expires: 300",
        "Allow: INVITE, ACK, CANCEL, BYE, OPTIONS",
        "User-Agent: orion-sip-smoke/1.0",
    ]
    if auth:
        realm = auth.get("realm", server)
        nonce = auth["nonce"]
        qop = auth.get("qop", "")
        uri = request_uri
        ha1 = md5(user, realm, password)
        ha2 = md5("REGISTER", uri)
        if "auth" in qop.split(","):
            nc = "00000001"
            cnonce = f"{random.randrange(1 << 28):08x}"
            response = md5(ha1, nonce, nc, cnonce, "auth", ha2)
            auth_hdr = (
                f'Digest username="{user}", realm="{realm}", nonce="{nonce}", uri="{uri}", '
                f'response="{response}", algorithm=MD5, qop=auth, nc={nc}, cnonce="{cnonce}"'
            )
        else:
            response = md5(ha1, nonce, ha2)
            auth_hdr = (
                f'Digest username="{user}", realm="{realm}", nonce="{nonce}", uri="{uri}", '
                f'response="{response}", algorithm=MD5'
            )
        if auth.get("opaque"):
            auth_hdr += f', opaque="{auth["opaque"]}"'
        lines.append(f"Authorization: {auth_hdr}")
    lines.extend(["Content-Length: 0", "", ""])
    return "\r\n".join(lines).encode()


def recv_sip_for_call(sock: socket.socket, call_id: str, timeout: float = 5.0) -> str:
    """Đọc UDP đến khi thấy response cùng Call-ID (bỏ OPTIONS qualify của Asterisk)."""
    sock.settimeout(timeout)
    deadline = time.time() + timeout
    while time.time() < deadline:
        remaining = max(0.1, deadline - time.time())
        sock.settimeout(remaining)
        try:
            raw = sock.recv(65535).decode(errors="replace")
        except socket.timeout:
            break
        # Bỏ request đến (OPTIONS/NOTIFY…) — chỉ lấy SIP/2.0 response
        if not raw.startswith("SIP/2.0"):
            continue
        if f"Call-ID: {call_id}" not in raw and f"Call-ID:{call_id}" not in raw:
            continue
        return raw
    raise socket.timeout


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    csv_path = root / "accounts.csv"
    if not csv_path.exists():
        print("Thiếu accounts.csv — chạy ./scripts/gen-accounts.sh", file=sys.stderr)
        return 2

    line = csv_path.read_text().strip().splitlines()[1]
    user, _webrtc, password, *_rest = line.split(",")
    server = os.environ.get("SIP_SERVER", "127.0.0.1")
    port = int(os.environ.get("SIP_PORT", "5060"))
    local_ip = os.environ.get("SIP_CONTACT_IP", "127.0.0.1")

    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind(("0.0.0.0", 0))
    local_port = sock.getsockname()[1]

    call_id = f"{random.randrange(1 << 32)}@{local_ip}"
    from_tag = f"{random.randrange(1 << 30)}"
    branch = f"z9hG4bK{random.randrange(1 << 32):x}"

    print(f"REGISTER {user} -> {server}:{port}")
    sock.sendto(
        build_register(user, password, server, port, branch, call_id, from_tag, 1, local_ip, local_port),
        (server, port),
    )
    resp1 = recv_sip_for_call(sock, call_id)
    print("--- response 1 ---")
    print(resp1.split("\r\n\r\n")[0])
    status1 = resp1.split("\r\n", 1)[0]
    if "200" in status1:
        print("OK: REGISTER 200")
        return 0
    if "401" not in status1 and "407" not in status1:
        print("FAIL: expected 401/407", file=sys.stderr)
        return 1

    challenge = None
    for raw in resp1.split("\r\n"):
        low = raw.lower()
        if low.startswith("www-authenticate:") or low.startswith("proxy-authenticate:"):
            challenge = parse_challenge(raw.split(":", 1)[1])
            break
    if not challenge or "nonce" not in challenge:
        print("FAIL: no digest challenge", file=sys.stderr)
        return 1

    branch2 = f"z9hG4bK{random.randrange(1 << 32):x}"
    sock.sendto(
        build_register(
            user, password, server, port, branch2, call_id, from_tag, 2, local_ip, local_port, auth=challenge
        ),
        (server, port),
    )
    resp2 = recv_sip_for_call(sock, call_id)
    print("--- response 2 ---")
    print(resp2.split("\r\n\r\n")[0])
    if "200" in resp2.split("\r\n", 1)[0]:
        print("OK: REGISTER 200")
        return 0
    print("FAIL: REGISTER not accepted", file=sys.stderr)
    return 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except socket.timeout:
        print("FAIL: timeout waiting SIP response", file=sys.stderr)
        raise SystemExit(1)
