# JEE Arena — Docker image (works on Hugging Face Spaces, free, no card needed)
FROM node:20-slim
WORKDIR /app
COPY server.js index.html app.js data.js splash.js package.json ./
ENV PORT=7860
EXPOSE 7860
CMD ["node", "server.js"]
