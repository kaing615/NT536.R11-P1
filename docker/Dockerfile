
FROM andrius/asterisk@sha256:1b5199feff51dfd0b24975e49292c7acc787026b297b043e2aff301cbc7db523

USER root

# Image gốc ghim theo digest nên không tự nhận bản vá Debian — nâng cấp gói khi build để qua Trivy
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends openssl ca-certificates netcat-openbsd \
    && rm -rf /var/lib/apt/lists/* \
    && cp -a /etc/asterisk /opt/asterisk-stock

COPY docker/asterisk-entrypoint.sh /usr/local/bin/asterisk-entrypoint.sh
RUN chmod 755 /usr/local/bin/asterisk-entrypoint.sh

HEALTHCHECK --interval=15s --timeout=10s --start-period=45s --retries=10 \
  CMD asterisk -rx "core show version" || exit 1

ENTRYPOINT ["/usr/local/bin/asterisk-entrypoint.sh"]
CMD ["/usr/sbin/asterisk", "-vvvdddf", "-T", "-W", "-U", "asterisk", "-p"]
