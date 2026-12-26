FROM python:3.12-slim@sha256:d348349087e79cfc52b4a3eda389c62ff9cee8f71f01cafb9e0f4e3e7eb70c14
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN groupadd -g 568 ngtep && useradd --no-log-init --home-dir /nonexistent --shell /usr/sbin/nologin -u 568 -g 568 ngtep \
    && install -d -o 568 -g 568 -m 0700 /data \
    && python -m pip install --no-cache-dir --only-binary=:all: pdfplumber==0.11.9 pdfminer.six==20251230 pypdfium2==5.13.0 pillow==13.0.0 cryptography==50.0.0 cffi==2.1.1 charset-normalizer==3.5.3 pycparser==3.0 \
    && python -m pip check \
    && python -m pip uninstall --yes pip
COPY --chown=0:0 server.py parcel.py projects77.py normwatch80.py normregistry80.py radarsources82.py ./
COPY --chown=0:0 tools/pdfplumber_extract.py ./tools/pdfplumber_extract.py
COPY --chown=0:0 dist ./dist
USER 568:568
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz',timeout=3).close()"]
ENTRYPOINT ["python", "/app/server.py"]
