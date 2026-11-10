FROM node:20.18.1-bookworm-slim
WORKDIR /app
COPY package.json ./
COPY accounts.json ./
COPY src ./src
USER node
EXPOSE 8790
CMD ["node", "src/index.js"]
