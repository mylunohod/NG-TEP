FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN groupadd -g 568 ngtep && useradd --no-log-init --home-dir /nonexistent --shell /usr/sbin/nologin -u 568 -g 568 ngtep \
    && install -d -o 568 -g 568 -m 0700 /data
COPY --chown=0:0 server.py parcel.py projects77.py ./
COPY --chown=0:0 dist ./dist
USER 568:568
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz',timeout=3).close()"]
ENTRYPOINT ["python", "/app/server.py"]
