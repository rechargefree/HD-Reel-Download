FROM python:3.11-slim
RUN pip install --no-cache-dir fastapi uvicorn yt-dlp
COPY server.py /app/server.py
WORKDIR /app
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-10000}"]
