FROM node:24-bookworm-slim
WORKDIR /app
COPY public/ ./public/
COPY server/ ./server/
RUN mkdir -p /data && chown node:node /data
ENV DATA_DIR=/data PORT=3000
USER node
EXPOSE 3000
CMD ["node","server/start.mjs"]
