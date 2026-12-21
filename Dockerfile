# JEE Arena v2 — Docker image (Render / Railway / Fly.io / HF Spaces)
FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.js index.html app.js data.js splash.js ./
COPY google*.html ./
ENV PORT=7860
EXPOSE 7860
CMD ["node", "server.js"]
