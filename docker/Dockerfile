# Asterisk 20 LTS — pin digest (không dùng :latest)
# Lý do chọn 20 thay vì 22:
# - Asterisk 20 là LTS ổn định, tài liệu/community nhiều (phù hợp đồ án 2 ngày).
# - Image andrius/asterisk 20.21.0 có đủ: PJSIP, WSS (res_pjsip_transport_websocket),
#   res_http_websocket, res_srtp, codec ulaw/alaw/g722.
# - Opus: KHÔNG có trong image 20 này. Nếu cần Opus (WebRTC chất lượng cao hơn),
#   đổi BASE sang andrius/asterisk@sha256:887595176c64d3bc10387f198b6248347cb5a91969f377b1b64641aeaf11acea
#   (Asterisk 22.11.0 có codec_opus.so) và thêm allow=opus vào template WebRTC.
# Kiểm tra module: docker run --rm <image> ls /usr/lib/asterisk/modules | grep -E 'opus|pjsip|srtp'

FROM andrius/asterisk@sha256:1b5199feff51dfd0b24975e49292c7acc787026b297b043e2aff301cbc7db523

USER root

# openssl: tự tạo cert self-signed nếu thiếu khi start
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && cp -a /etc/asterisk /opt/asterisk-stock

COPY docker/asterisk-entrypoint.sh /usr/local/bin/asterisk-entrypoint.sh
RUN chmod 755 /usr/local/bin/asterisk-entrypoint.sh

# Healthcheck ở image-level (compose vẫn override/dùng thêm)
HEALTHCHECK --interval=15s --timeout=10s --start-period=45s --retries=10 \
  CMD asterisk -rx "core show version" || exit 1

# Asterisk tự drop quyền bằng -U asterisk (entrypoint gốc andrius map PUID/PGID)
ENTRYPOINT ["/usr/local/bin/asterisk-entrypoint.sh"]
CMD ["/usr/sbin/asterisk", "-vvvdddf", "-T", "-W", "-U", "asterisk", "-p"]
