FROM node:22-alpine AS build
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./backend/app
COPY --from=build /build/dist ./frontend/dist
RUN useradd --create-home arena && mkdir /data && chown arena:arena /data
USER arena
WORKDIR /app/backend
ENV ARENA_DB_PATH=/data/arena_leaderboard.db ARENA_SCORE_MODE=readonly PORT=8000
EXPOSE 8000
CMD ["sh","-c","uvicorn app.main:app --host 0.0.0.0 --port \"$PORT\""]
