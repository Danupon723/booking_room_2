FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
# โฟลเดอร์ฐานข้อมูล SQLite (mount เป็น volume) ให้ผู้ใช้ node เขียนได้
RUN mkdir -p data && chown -R node:node data
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "--disable-warning=ExperimentalWarning", "src/server.js"]
